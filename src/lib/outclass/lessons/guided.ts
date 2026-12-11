import { caseFeedback } from "../case-feedback";
import { choiceQuality } from "../choice-quality";
import { skillCases } from "../skill-cases";
import { skillCheckCompanions } from "../skill-check-companions";
import { starterPracticeSteps } from "../skill-practice-steps";
import { exhibitFor } from "../study-exhibits";
import { optionOrder, promptKey } from "../option-order";
import type { Lesson } from "../generation/schemas";
import { readTransferChoice } from "../generation/transfer-choice";
import { challengeFor } from "./challenges";
import type { GuidedLab, GuidedProbe, LessonStep, RunState } from "./contract";
import { numberUnit } from "./numbers";
import { visualPairs } from "./checks";

type Practice = NonNullable<RunState["guided"]>;
type PracticeContext = {
  foundation?: string;
  needsSupport?: boolean;
  missedPrompts?: string[];
  variant: number;
};

export function guidedPractice(source: string, target: string, lesson: Lesson, context?: PracticeContext): Practice {
  const used = new Set([lesson.anchor.prompt, ...lesson.transfer.flatMap(t => [t.prompt, readTransferChoice(t)?.prompt ?? ""])].map(promptKey));
  const missed = new Set(context?.missedPrompts?.map(promptKey));
  function take(slug: string, title: string, role: GuidedProbe["role"]): GuidedProbe | undefined {
    const cases = [...(skillCases[slug] ?? []), skillCheckCompanions[slug]];
    const candidates = cases.flatMap((q, index) => {
      if (!q || used.has(promptKey(q[0])) || choiceQuality(q.slice(1), 0) < 0.5) return [];
      const exhibit = exhibitFor(slug, index);
      const previouslyMissed = missed.has(promptKey(q[0]));
      // Revisit a missed prompt only after teaching. Start with a fresh worked example when possible.
      const priority = Number(previouslyMissed) * (role === "application" ? 2 : -2)
        + Number(!!exhibit && (role === "prediction" || role === "foundation"));
      return [{ q, index, exhibit, priority }];
    });
    const rank = (index: number) => (index + (context?.variant ?? 0)) % cases.length;
    candidates.sort((a, b) => b.priority - a.priority || rank(a.index) - rank(b.index));
    if (!candidates.length) return;
    const { q, index, exhibit } = candidates[0];
    used.add(promptKey(q[0]));
    return { title, role, prompt: q[0], options: q.slice(1), correctIndex: 0, explanation: caseFeedback(slug, index, q[1]),
      hints: starterPracticeSteps[slug]?.slice(0, 2), ...(exhibit && { exhibit }) };
  }

  const warmup = take(source, "Warm up with your strength", "warmup");
  const prediction = take(target, "Make a prediction", "prediction");
  const application = take(target, "Try it in a new situation", "application");
  const practice: Practice = {
    lead: [warmup, prediction].filter((q): q is GuidedProbe => !!q),
    apply: application ? [application] : [], cursor: 0,
  };
  const steps = starterPracticeSteps[target];
  if (!context || !steps) return practice;

  const foundation = context.foundation ? take(context.foundation, "Check a building block", "foundation") : undefined;
  const stretch = challengeFor(target, context.variant);
  const challenge = take(target, "Try it on your own", "challenge");
  practice.plan = {
    variant: context.variant,
    method: [...steps], warmup: take(source, "Rebuild the starting skill", "foundation"),
    foundation, stretch,
  };
  const lab: GuidedLab = {
    title: "Build a solution plan",
    concept: "Map out a way to tackle the next problem.",
    checkpoints: steps.map((observation, i) => ({ cue: ["Start", "Apply", "Check"][i], observation })),
  };
  if (context.needsSupport) {
    if (foundation) practice.lead.splice(prediction ? -1 : practice.lead.length, 0, foundation);
    practice.apply.unshift(lab);
  } else {
    practice.apply.push(lab);
  }
  const independent = challenge ?? stretch;
  if (independent) practice.apply.push(independent);
  return practice;
}

export function currentPractice(stage: number, guided: RunState["guided"]) {
  if (stage === 1 && guided && guided.cursor > 0) return guided.lead[guided.cursor - 1];
  if (stage === 3 && guided) return guided.apply[guided.cursor];
  if (stage === 4 && guided?.cursor === 0) return guided.repair;
}

export function currentLab(stage: number, guided: RunState["guided"]): Extract<LessonStep, { kind: "visual_bridge" }> | undefined {
  const lab = currentPractice(stage, guided);
  if (!lab || !("checkpoints" in lab)) return;
  const widget = {
    kind: "visual_bridge" as const, visualType: "evidence_board" as const,
    title: lab.title, instructions: "Put the pieces in order to rebuild the method.",
    labels: lab.checkpoints.map(point => point.cue),
    checkpoints: lab.checkpoints.map((point, i) => ({ value: i + 1, observation: point.observation })),
    slider: { min: 1, max: lab.checkpoints.length, initial: 1, step: 1, label: "Step" },
  };
  return { kind: widget.kind, widget, concept: lab.concept, pairs: visualPairs(widget) };
}

export function bridgeActivity(stage: number, guided: RunState["guided"]) {
  const lead = guided?.lead.length ?? 0, apply = guided?.apply.length ?? 0;
  const total = 4 + lead + apply + Number(!!guided?.repair);
  const cursor = guided?.cursor ?? 0;
  const number = stage === 1 ? 1 + cursor : stage === 2 ? 2 + lead : stage === 3 ? 3 + lead + cursor
    : stage === 4 ? 4 + lead + apply + cursor : total;
  const title = currentPractice(stage, guided)?.title ?? ["", "Start with your strength", "Explore the connection",
    "Transfer challenge 1", "Transfer challenge 2", "Bridge complete"][stage];
  return { number, total, title };
}

export function nextBridgeActivity(stage: number, guided: RunState["guided"]) {
  const stays = guided && ((stage === 1 && guided.cursor < guided.lead.length)
    || (stage === 3 && guided.cursor < guided.apply.length) || (stage === 4 && guided.cursor === 0 && guided.repair));
  return { stage: stays ? stage : stage + 1, guided: guided ? { ...guided, cursor: stays ? guided.cursor + 1 : 0 } : undefined };
}

function repairLab(question: Pick<GuidedProbe, "prompt" | "explanation">, method: string[]): GuidedLab {
  return {
    title: "Trace the solution",
    concept: question.prompt,
    checkpoints: [
      { cue: "Set up", observation: method[0] },
      { cue: "Worked answer", observation: question.explanation },
      { cue: "Check the reasoning", observation: method[2] },
    ],
  };
}

// Change only future activities. We store the resulting path in the same versioned write
// as the answer so retries from another device cannot insert extra practice twice.
export function adaptPractice(stage: number, guided: RunState["guided"], correct: boolean, lesson: Lesson): RunState["guided"] {
  if (!guided?.plan) return guided;
  const { warmup, foundation, method, stretch } = guided.plan;
  const practice = currentPractice(stage, guided);
  if (stage === 1 && !practice && !correct && warmup) {
    return { ...guided, lead: [warmup, ...guided.lead] };
  }
  if (practice && "role" in practice) {
    if (practice.role === "prediction" && !correct) {
      const lead = foundation && !guided.lead.some(q => q.prompt === foundation.prompt) ? [...guided.lead, foundation] : guided.lead;
      const apply = [repairLab(practice, method), ...guided.apply.filter(q => !("checkpoints" in q))];
      return { ...guided, lead, apply };
    }
    if (practice.role === "application") {
      const apply = [...guided.apply];
      if (correct && stretch) {
        const i = apply.findIndex(q => "role" in q && q.role === "challenge");
        if (i >= 0) apply[i] = stretch;
      } else if (!correct) {
        const index = guided.cursor + 1;
        const replace = apply[index] && "checkpoints" in apply[index];
        apply.splice(index, replace ? 1 : 0, repairLab(practice, method));
      }
      return { ...guided, apply };
    }
  }
  if (stage === 3 && !practice && !correct) {
    const transfer = readTransferChoice(lesson.transfer[0]);
    if (transfer) return { ...guided, repair: repairLab(transfer, method) };
  }
  return guided;
}

export function bridgeChoice(lesson: Lesson, stage: number, runId: string, guided: RunState["guided"]) {
  const probe = currentPractice(stage, guided);
  if (probe && "checkpoints" in probe) return;
  const transfer = !probe && (stage === 3 || stage === 4) && lesson.bridge.widget.kind !== "studio_critique"
    ? readTransferChoice(lesson.transfer[stage - 3]) : undefined;
  const q = probe ?? (stage === 1 ? lesson.anchor : transfer);
  if (!q) return;
  const ordinal = bridgeActivity(stage, guided).number - (stage > 2 ? 2 : 1);
  const seed = guided?.plan ? runId + ":" + ordinal + ":" + q.prompt : guided ? runId : undefined;
  const order = optionOrder(seed, ordinal, q.prompt, q.correctIndex, q.options.length);
  const unit = probe && guided?.plan ? numberUnit(q.prompt, q.options) : undefined;
  return {
    correct: order.indexOf(q.correctIndex), explanation: q.explanation,
    publicChoice: { prompt: q.prompt, options: order.map(i => q.options[i]),
      hints: probe ? probe.hints ?? [] : stage === 1 ? [lesson.anchor.transferHook] : lesson.transfer[stage - 3].hints,
      ...(unit !== undefined && { numberUnit: unit }),
      ...((probe?.mentalMathOnly || (stage === 1 && !probe && lesson.anchor.mentalMathOnly)
        || (transfer && lesson.transfer[stage - 3].mentalMathOnly)) && { mentalMathOnly: true }),
      ...(probe?.exhibit && { exhibit: probe.exhibit }) },
  };
}
