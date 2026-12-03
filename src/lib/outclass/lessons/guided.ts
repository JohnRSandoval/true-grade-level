import { caseFeedback } from "../case-feedback";
import { skillCases } from "../skill-cases";
import { skillCheckCompanions } from "../skill-check-companions";
import { exhibitFor } from "../study-exhibits";
import { optionOrder, promptKey } from "../option-order";
import type { Lesson } from "../generation/schemas";
import { readTransferChoice } from "../generation/transfer-choice";
import type { GuidedProbe, RunState } from "./contract";

export function guidedPractice(source: string, target: string, lesson: Lesson): NonNullable<RunState["guided"]> {
  const used = new Set([lesson.anchor.prompt, ...lesson.transfer.flatMap(t => [t.prompt, readTransferChoice(t)?.prompt ?? ""])].map(promptKey));
  function take(slug: string, title: string): GuidedProbe[] {
    const candidates = [...(skillCases[slug] ?? []), skillCheckCompanions[slug]];
    for (const [index, q] of candidates.entries()) {
      if (!q || used.has(promptKey(q[0]))) continue;
      used.add(promptKey(q[0]));
      const exhibit = exhibitFor(slug, index);
      return [{ title, prompt: q[0], options: q.slice(1), correctIndex: 0, explanation: caseFeedback(slug, index, q[1]),
        ...(exhibit && { exhibit }) }];
    }
    return [];
  }
  return { lead: [...take(source, "Warm up with your strength"), ...take(target, "Make a prediction")],
    apply: take(target, "Try it in a new situation"), cursor: 0 };
}

export function currentPractice(stage: number, guided: RunState["guided"]) {
  if (stage === 1 && guided && guided.cursor > 0) return guided.lead[guided.cursor - 1];
  if (stage === 3 && guided) return guided.apply[guided.cursor];
}

export function bridgeActivity(stage: number, guided: RunState["guided"]) {
  const lead = guided?.lead.length ?? 0, apply = guided?.apply.length ?? 0;
  const total = 4 + lead + apply;
  const cursor = guided?.cursor ?? 0;
  const number = stage === 1 ? 1 + cursor : stage === 2 ? 2 + lead : stage === 3 ? 3 + lead + cursor : total;
  const title = currentPractice(stage, guided)?.title ?? ["", "Start with your strength", "Explore the connection",
    "Transfer challenge 1", "Transfer challenge 2", "Bridge complete"][stage];
  return { number, total, title };
}

export function nextBridgeActivity(stage: number, guided: RunState["guided"]) {
  const stays = guided && ((stage === 1 && guided.cursor < guided.lead.length) || (stage === 3 && guided.cursor < guided.apply.length));
  return { stage: stays ? stage : stage + 1, guided: guided ? { ...guided, cursor: stays ? guided.cursor + 1 : 0 } : undefined };
}

export function bridgeChoice(lesson: Lesson, stage: number, runId: string, guided: RunState["guided"]) {
  const probe = currentPractice(stage, guided);
  const transfer = !probe && (stage === 3 || stage === 4) && lesson.bridge.widget.kind !== "studio_critique"
    ? readTransferChoice(lesson.transfer[stage - 3]) : undefined;
  const q = probe ?? (stage === 1 ? lesson.anchor : transfer);
  if (!q) return;
  const ordinal = bridgeActivity(stage, guided).number - (stage > 2 ? 2 : 1);
  const order = optionOrder(guided ? runId : undefined, ordinal, q.prompt, q.correctIndex, q.options.length);
  return {
    correct: order.indexOf(q.correctIndex), explanation: q.explanation,
    publicChoice: { prompt: q.prompt, options: order.map(i => q.options[i]),
      hints: probe ? [] : stage === 1 ? [lesson.anchor.transferHook] : lesson.transfer[stage - 3].hints,
      ...((probe?.mentalMathOnly || (stage === 1 && !probe && lesson.anchor.mentalMathOnly)
        || (transfer && lesson.transfer[stage - 3].mentalMathOnly)) && { mentalMathOnly: true }),
      ...(probe?.exhibit && { exhibit: probe.exhibit }) },
  };
}
