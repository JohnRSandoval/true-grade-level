import "server-only";

import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createGenerationProvider } from "../generation/provider";
import { bridgeConcept } from "../generation/fallback";
import { generateLesson, replacementTransfer } from "../generation/service";
import { lessonSchema, type Lesson } from "../generation/schemas";
import { seededSandbox, seededVisual } from "../generation/simulations";
import { readTransferChoice } from "../generation/transfer-choice";
import { verifyStudioPass } from "../studio/service";
import type { Database } from "../types";
import { learnerSkillStates } from "../skill-evidence";
import { adaptPractice, bridgeActivity, bridgeChoice, currentLab, currentPractice, guidedPractice, nextBridgeActivity } from "./guided";
import { checkNumberAnswer } from "./numbers";
import { skillPracticeSteps } from "../skill-practice-steps";
import { sequenceOrder } from "../adaptive-order";
import { passesAnalogy, visualPairs } from "./checks";
import { passesMatrix } from "./matrix";
import { runStateSchema, type LessonStep, type LessonSubmission, type RunFeedback, type RunState } from "./contract";
import { lessonDatabase, type LessonRunRow } from "./database";
import type { LessonRoute } from "./route-id";
import { gradeSandbox, makeSandbox } from "./sandbox";

type Db = SupabaseClient<Database>;

export class LessonRunError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function readLatestRun(db: Db, userId: string, route: LessonRoute, activeOnly = false) {
  let query = lessonDatabase(db).from("outclass_lesson_runs").select("*")
    .eq("user_id", userId).eq("source_node_id", route.sourceId)
    .eq("target_node_id", route.targetId).eq("widget", route.widget);
  if (activeOnly) query = query.lt("stage", 5);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data;
}

async function readRun(db: Db, userId: string, runId: string, route: LessonRoute) {
  const { data, error } = await lessonDatabase(db).from("outclass_lesson_runs").select("*")
    .eq("id", runId).eq("user_id", userId).eq("source_node_id", route.sourceId)
    .eq("target_node_id", route.targetId).eq("widget", route.widget).maybeSingle();
  if (error) throw error;
  return data;
}

export async function openLessonRun(db: Db, userId: string, route: LessonRoute, restart: boolean) {
  const existing = await readLatestRun(db, userId, route);
  if (existing) {
    if (existing.stage < 5) return existing;
    const current = await learnerSkillStates(db, userId, [route.targetId]);
    if (current.error) throw current.error;
    const previous = runStateSchema.parse(existing.state_json);
    const status = current.data[0]?.status ?? previous.mastery_status;
    const reopened = status === "gap" && previous.mastery_status === "mastered" && previous.transfer_results.every(Boolean);
    if (status === "mastered" || (!restart && !reopened)) return existing;
  }

  const requestSlot = await db.rpc("outclass_take_generation_request", { learner_id: userId });
  if (requestSlot.error) throw requestSlot.error;
  if (!requestSlot.data) throw new LessonRunError(429, "Too many requests. Try again shortly.");

  const { data: profile, error: profileError } = await db.from("outclass_profiles").select("current_grade")
    .eq("user_id", userId).maybeSingle();
  if (profileError) throw profileError;
  const generated = await generateLesson(db, userId, {
    source_strength_node_id: route.sourceId,
    target_gap_node_id: route.targetId,
    preferred_widget: route.widget,
    user_grade: profile?.current_grade ?? null,
  }, createGenerationProvider());

  const { data: nodes, error: nodeError } = await db.from("outclass_skill_nodes").select("id,slug,prerequisite_ids,grade_equivalent")
    .in("id", [route.sourceId, route.targetId]);
  if (nodeError) throw nodeError;
  const source = nodes.find(node => node.id === route.sourceId);
  const target = nodes.find(node => node.id === route.targetId);
  if (!source || !target) throw new LessonRunError(404, "This skill is unavailable.");
  const [evidence, prerequisites] = await Promise.all([
    learnerSkillStates(db, userId, [target.id, ...target.prerequisite_ids]),
    target.prerequisite_ids.length ? db.from("outclass_skill_nodes").select("id,slug,grade_equivalent")
      .in("id", target.prerequisite_ids).lte("grade_equivalent", target.grade_equivalent) : { data: [], error: null },
  ]);
  if (evidence.error) throw evidence.error;
  if (prerequisites.error) throw prerequisites.error;
  const states = new Map(evidence.data.map(row => [row.skill_node_id, row]));
  const targetState = states.get(target.id);
  const priority = (id: string) => ({ gap: 0, in_progress: 1, unmapped: 2, mastered: 3 })[states.get(id)?.status ?? "unmapped"];
  const [foundation] = prerequisites.data.sort((a, b) => priority(a.id) - priority(b.id)
    || b.grade_equivalent - a.grade_equivalent || a.slug.localeCompare(b.slug));
  const priorVariant = existing ? runStateSchema.parse(existing.state_json).guided?.plan?.variant : undefined;
  const guided = guidedPractice(source.slug, target.slug, generated.lesson, {
    foundation: foundation?.slug,
    needsSupport: !!existing || targetState?.status === "gap" || (foundation && states.get(foundation.id)?.status === "gap"),
    missedPrompts: targetState?.missedPrompts,
    variant: priorVariant === undefined ? randomInt(4) : (priorVariant + randomInt(1, 4)) % 4,
  });
  const { data, error } = await lessonDatabase(db).from("outclass_lesson_runs").insert({
    state_json: { guided, transfer_results: [] },
    source_node_id: route.sourceId,
    target_node_id: route.targetId,
    user_id: userId,
    widget: route.widget,
    bank_item_id: generated.id,
    payload_json: generated.lesson,
  }).select("*").single();

  if (error?.code === "23505") {
    const concurrent = await readLatestRun(db, userId, route);
    if (concurrent) return concurrent;
  }
  if (error) throw error;
  return data;
}

function currentStep(lesson: Lesson, run: LessonRunRow, state: RunState): LessonStep {
  const { widget, concept } = lesson.bridge;

  const lab = currentLab(run.stage, state.guided);
  if (lab) {
    const puzzleOrder = sequenceOrder(run.id + ":" + run.version, lab.concept, lab.pairs.length);
    return { ...lab, puzzleOrder };
  }
  const choice = bridgeChoice(lesson, run.stage, run.id, state.guided);
  if (choice) return run.stage === 1 || currentPractice(run.stage, state.guided)
    ? { kind: "anchor", choice: choice.publicChoice }
    : { kind: "transfer", index: run.stage - 2, choice: choice.publicChoice };
  if (run.stage === 2) {
    if (widget.kind === "visual_bridge") return { kind: widget.kind, concept, widget, pairs: visualPairs(widget) };
    if (widget.kind === "code_sandbox") return { kind: widget.kind, concept, title: widget.title, exercise: makeSandbox(widget) };
    return {
      kind: widget.kind, stage: 2, prompt: widget.instructions, sample: widget.sample,
      strengthHint: concept, rubric: widget.rubric,
    };
  }
  if (run.stage === 3 || run.stage === 4) {
    const challenge = lesson.transfer[run.stage - 3];
    if (widget.kind === "studio_critique") {
      return {
        kind: widget.kind, stage: run.stage, prompt: challenge.prompt,
        strengthHint: challenge.hints.join(" "), rubric: widget.rubric,
      };
    }
    throw new LessonRunError(503, "This transfer question is temporarily unavailable.");
  }

  return {
    kind: "complete", mastery: state.mastery_prob ?? 0, mastered: state.mastery_status === "mastered",
    transferResults: state.transfer_results,
  };
}

async function lessonForStage(db: Db, run: LessonRunRow) {
  const lesson = lessonSchema.parse(run.payload_json);
  const { widget, concept } = lesson.bridge;
  const needsSimulation = (widget.kind === "visual_bridge" && !("visualType" in widget))
    || (widget.kind === "code_sandbox" && !("variables" in widget));
  if (run.stage !== 2 || !needsSimulation) return lesson;

  const { data: nodes, error } = await db.from("outclass_skill_nodes").select("*")
    .in("id", [run.source_node_id, run.target_node_id]);
  if (error) throw error;
  const source = nodes.find(node => node.id === run.source_node_id);
  const target = nodes.find(node => node.id === run.target_node_id);
  if (!source || !target) return lesson;
  const linkedConcept = bridgeConcept(source, target, concept);
  return {
    ...lesson,
    bridge: {
      concept: linkedConcept,
      widget: widget.kind === "visual_bridge" ? seededVisual(target, linkedConcept, skillPracticeSteps(target)[2])
        : seededSandbox(target),
    },
  };
}

async function ensureTransferQuestion(db: Db, run: LessonRunRow): Promise<LessonRunRow> {
  const guided = runStateSchema.parse(run.state_json).guided;
  if (currentPractice(run.stage, guided)) return run;
  if ((run.stage !== 3 && run.stage !== 4) || run.widget === "studio_critique") return run;
  const lesson = lessonSchema.parse(run.payload_json);
  const index = run.stage - 3;
  if (readTransferChoice(lesson.transfer[index])) return run;

  const sibling = lesson.transfer[1 - index];
  const replacement = await replacementTransfer(db, run.target_node_id, [
    lesson.anchor.prompt, readTransferChoice(sibling)?.prompt ?? sibling.prompt,
    ...(guided?.lead ?? []).map(q => q.prompt),
    ...(guided?.apply ?? []).flatMap(q => "prompt" in q ? [q.prompt] : []),
  ]);
  if (!replacement || !readTransferChoice(replacement)) {
    throw new LessonRunError(503, "This transfer question is temporarily unavailable.");
  }
  lesson.transfer[index] = replacement;

  // A submission from a browser that still shows the old choices must refresh.
  const { data, error } = await lessonDatabase(db).from("outclass_lesson_runs")
    .update({ payload_json: lesson, version: run.version + 1 })
    .eq("id", run.id).eq("user_id", run.user_id).eq("stage", run.stage).eq("version", run.version)
    .select("*").maybeSingle();
  if (error) throw error;
  if (data) return data;
  const latest = await readRun(db, run.user_id, run.id, {
    sourceId: run.source_node_id, targetId: run.target_node_id, widget: run.widget,
  });
  if (!latest) throw new LessonRunError(404, "This lesson run is unavailable.");
  if (latest.version <= run.version) throw new LessonRunError(503, "This transfer question is temporarily unavailable.");
  return ensureTransferQuestion(db, latest);
}

export async function showLessonRun(db: Db, userId: string, run: LessonRunRow) {
  run = await ensureTransferQuestion(db, run);
  const lesson = await lessonForStage(db, run);
  const state = runStateSchema.parse(run.state_json);
  const [profile, current] = await Promise.all([
    db.from("outclass_profiles").select("xp").eq("user_id", userId).maybeSingle(),
    run.stage === 5 ? learnerSkillStates(db, userId, [run.target_node_id]) : null,
  ]);
  if (profile.error || current?.error) throw profile.error || current?.error;
  // The receipt is immutable, but a subsequent diagnostic, review, or transfer
  // can reopen a lifetime mastery. Keep "Practice again" aligned with the map.
  const latest = current?.data?.[0];
  if (latest) {
    state.mastery_status = latest.status;
    state.mastery_prob = latest.mastery_prob;
  }
  return {
    runId: run.id, stage: run.stage, version: run.version, xp: profile.data?.xp ?? 0,
    itemId: run.stage < 5 ? run.bank_item_id ?? undefined : undefined,
    activity: bridgeActivity(run.stage, state.guided), feedback: state.feedback,
    step: currentStep(lesson, run, state),
  };
}

async function assess(
  db: Db, userId: string, run: LessonRunRow, lesson: Lesson, submission: LessonSubmission, state: RunState,
): Promise<RunFeedback | null> {
  const { widget } = lesson.bridge;
  const lab = currentLab(run.stage, state.guided);
  if (lab) {
    if (submission.kind !== "visual") return null;
    const correct = passesAnalogy(lab.widget, submission.mapping, submission.visited);
    const mismatch = lab.pairs.find(pair => submission.mapping[pair.id] !== pair.id);
    return { correct, message: correct ? lab.pairs.at(-1)!.observation
      : mismatch ? `Revisit step ${mismatch.id + 1}, “${mismatch.cue}.” Which piece fits there?` : "Explore every step before continuing." };
  }
  const choice = bridgeChoice(lesson, run.stage, run.id, state.guided);
  if (choice) {
    if (submission.kind === "number" && choice.publicChoice.numberUnit !== undefined) {
      const correct = checkNumberAnswer(submission.value, choice.publicChoice.options[choice.correct]);
      return { correct, message: choice.explanation };
    }
    if (submission.kind !== "choice" || submission.index >= choice.publicChoice.options.length) return null;
    return { correct: submission.index === choice.correct, message: choice.explanation };
  }
  if ((run.stage === 2 || run.stage === 3 || run.stage === 4)
    && widget.kind === "studio_critique" && submission.kind === "studio") {
    const correct = await verifyStudioPass(db, userId, run.id, run.stage, submission.receiptId);
    return { correct, message: correct ? "Rubric check passed." : "Pass the rubric check to continue." };
  }
  if (run.stage === 2) {
    if (widget.kind === "visual_bridge" && submission.kind === "matrix") {
      const { data, error } = await db.from("outclass_skill_nodes").select("slug").eq("id", run.target_node_id).maybeSingle();
      if (error) throw error;
      if (data?.slug !== "math-linear-algebra") return null;
      const correct = passesMatrix(submission.points);
      return { correct, message: correct ? "You plotted both transformations. Each matrix row gives one coordinate of the output."
        : "Check the first row for x and the second row for y, including the signs." };
    }
    if (widget.kind === "visual_bridge" && submission.kind === "visual") {
      const correct = passesAnalogy(widget, submission.mapping, submission.visited);
      const summary = /^Apply .+ to the new skill/i.test(lesson.bridge.concept)
        ? "You finished the example. Try the same approach with a new problem." : lesson.bridge.concept;
      return { correct, message: correct ? summary : "Complete each step to move on." };
    }
    if (widget.kind === "code_sandbox" && submission.kind === "sandbox") {
      const result = gradeSandbox(makeSandbox(widget), submission.evidence);
      return {
        correct: result.passed,
        message: result.passed ? "Every test case passed." : result.note ?? "Review the tests and try another expression.",
      };
    }
  }
  return null;
}

export async function submitLessonRun(
  db: Db, userId: string, route: LessonRoute, runId: string, version: number, submission: LessonSubmission,
) {
  const existing = await readRun(db, userId, runId, route);
  if (!existing) throw new LessonRunError(404, "This lesson run is unavailable.");
  if (existing.version !== version || existing.stage === 5) return { run: existing, stale: true };
  const run = await ensureTransferQuestion(db, existing);
  if (run.version !== version) return { run, stale: true };

  const lesson = await lessonForStage(db, run);
  const state = runStateSchema.parse(run.state_json);
  const feedback = await assess(db, userId, run, lesson, submission, state);
  if (!feedback) throw new LessonRunError(400, "This submission does not match the current exercise.");
  if (!feedback.correct && (run.stage === 2 || submission.kind === "studio" || submission.kind === "visual")) {
    return { run, stale: false, feedback };
  }

  const lessonDb = lessonDatabase(db);
  if (run.stage === 4 && !currentPractice(run.stage, state.guided)) {
    const { data: finished, error } = await lessonDb.rpc("outclass_finish_lesson", {
      learner_id: userId, run_id: run.id, expected_version: version,
      passed: feedback.correct, feedback,
    });
    if (error) throw error;
    const latest = await readRun(db, userId, run.id, route);
    if (!latest) throw new LessonRunError(404, "This lesson run is unavailable.");
    return { run: latest, stale: !finished };
  }

  const nextActivity = nextBridgeActivity(run.stage, adaptPractice(run.stage, state.guided, feedback.correct, lesson));
  const updatedState: RunState = {
    ...state, guided: nextActivity.guided,
    feedback,
    transfer_results: run.stage === 3 && nextActivity.stage === 4 ? [feedback.correct] : state.transfer_results,
  };
  const { data: next, error } = await lessonDb.from("outclass_lesson_runs").update({
    stage: nextActivity.stage, version: version + 1, updated_at: new Date().toISOString(), state_json: updatedState,
  }).eq("id", run.id).eq("user_id", userId).eq("version", version).eq("stage", run.stage).select("*").maybeSingle();
  if (error) throw error;
  if (next) return { run: next, stale: false };

  const latest = await readRun(db, userId, run.id, route);
  if (!latest) throw new LessonRunError(404, "This lesson run is unavailable.");
  return { run: latest, stale: true };
}
