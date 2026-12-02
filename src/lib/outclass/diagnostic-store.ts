import "server-only";

import { z } from "zod";
import {
  DIAGNOSTIC_BREAK_MS, diagnosticBudgets, diagnosticClockRunning, diagnosticTierRising,
  elapsedDiagnosticTime, initialDiagnosticTheta, mapSubjects, nextDiagnosticSubject,
  selectAdaptiveItem, settleDiagnosticClock, shouldTakeDiagnosticBreak, subjectEstimates,
  itemSuccessProbability, type AdaptiveItem, type DiagnosticResponse, type Evidence,
  type SubjectEstimate, type SubjectRecord,
} from "./adaptive";
import { createOutclassAdminClient } from "./admin";
import {
  diagnosticResponseSchema, diagnosticScoresSchema, type DiagnosticAction, type DiagnosticView,
} from "./diagnostic-contract";
import { createGenerationProvider } from "./generation/provider";
import { isUsableQuestion, questionSchema, subjectIds, type Question } from "./generation/schemas";
import { generateQuestion } from "./generation/service";
import { getOutclassSubjects } from "./subject-store";
import { assessmentSubjects } from "./subjects";
import type { SkillOutcome } from "./achievements";
import type {
  OutclassDiagnosticDuration, OutclassDiagnosticSession, OutclassSkillNode, OutclassSubjectId,
} from "./types";

type Admin = NonNullable<ReturnType<typeof createOutclassAdminClient>>;
type Skill = Pick<OutclassSkillNode, "id" | "subject_id" | "tier" | "grade_equivalent" | "irt_difficulty">;
type BankItem = AdaptiveItem & { subject: OutclassSubjectId; payload: Question };

const stateSchema = z.object({
  version: z.literal(1),
  reportedGrade: z.number().min(0).max(18).nullable(),
  priors: z.record(z.enum(subjectIds), z.number().min(-3).max(3)),
  focus: z.array(z.enum(subjectIds)),
  assessedSubjects: z.array(z.enum(subjectIds)).min(1).optional(),
  questionId: z.uuid().nullable(),
  clock: z.object({
    elapsedMs: z.number().min(0),
    activeSinceMs: z.number().nullable(),
  }),
  breakUntilMs: z.number().nullable(),
  lastBreakAt: z.number().int().min(0),
});

type RunnerState = z.infer<typeof stateSchema>;
const historySchema = z.array(diagnosticResponseSchema).max(96);
const importedScores = z.partialRecord(z.enum(subjectIds), z.number().nullable());

export class DiagnosticError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function requireDb(): Admin {
  const db = createOutclassAdminClient();
  if (!db) throw new DiagnosticError(503, "Diagnostic storage is unavailable.");
  return db;
}

function getAnswers(row: OutclassDiagnosticSession) {
  return historySchema.parse(row.responses_json);
}

async function findSession(
  db: Admin, learner: string, lookup: { id: string } | { duration: OutclassDiagnosticDuration },
) {
  let query = db.from("outclass_diagnostic_sessions").select("*")
    .eq("user_id", learner).contains("runner_state", { version: 1 });
  if ("id" in lookup) query = query.eq("id", lookup.id);
  else query = query.eq("status", "in_progress").eq("duration_minutes", lookup.duration);
  const { data, error } = await query.order("started_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data && data.duration_minutes !== 3 ? { ...data, duration_minutes: data.duration_minutes } : null;
}

async function findItem(db: Admin, itemId: string, forSelection = false): Promise<BankItem | null> {
  let query = db.from("outclass_item_bank")
    .select("id,skill_node_id,difficulty,payload_json,node:outclass_skill_nodes!outclass_item_bank_skill_node_id_fkey(subject_id,tier,grade_equivalent)")
    .eq("id", itemId).eq("item_type", "mcq");
  // Already assigned items stay readable for active sessions, Back and scoring.
  if (forSelection) query = query.eq("is_selectable", true);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  if (!data?.node) return null;
  const parsed = questionSchema.safeParse(data.payload_json);
  if (!parsed.success || !isUsableQuestion(parsed.data)) return null;
  return {
    id: data.id, skillNodeId: data.skill_node_id, difficulty: data.difficulty,
    subject: data.node.subject_id, grade: data.node.grade_equivalent, tier: data.node.tier,
    payload: parsed.data,
  };
}

async function historyEvidence(db: Admin, responses: readonly DiagnosticResponse[]): Promise<Evidence[]> {
  const answeredIds = responses.filter(response => response.choice !== null).map(response => response.item_id);
  if (!answeredIds.length) return responses.map(response => ({ ...response, correct: null }));
  const { data, error } = await db.from("outclass_item_bank").select("id,payload_json").in("id", answeredIds);
  if (error) throw error;
  const correctById = new Map(data.flatMap(row => {
    const question = questionSchema.safeParse(row.payload_json);
    return question.success ? [[row.id, question.data.correctIndex] as const] : [];
  }));

  return responses.map(response => {
    const correctChoice = correctById.get(response.item_id);
    return {
      ...response,
      correct: response.choice === null || correctChoice === undefined ? null : response.choice === correctChoice,
    };
  });
}

async function subjectBank(db: Admin, subject: OutclassSubjectId) {
  const { data: skills, error: skillError } = await db.from("outclass_skill_nodes")
    .select("id,subject_id,tier,grade_equivalent,irt_difficulty").eq("subject_id", subject);
  if (skillError) throw skillError;
  if (skills.length === 0) return { skills, items: [] };
  const byId = new Map<string, Skill>(skills.map(skill => [skill.id, skill]));
  const { data: items, error } = await db.from("outclass_item_bank")
    .select("id,skill_node_id,difficulty,payload_json")
    .eq("item_type", "mcq").in("skill_node_id", [...byId.keys()]).eq("is_selectable", true)
    .order("is_ai_generated").order("id");
  if (error) throw error;

  return {
    skills,
    items: items.flatMap(row => {
      const skill = byId.get(row.skill_node_id);
      const parsed = questionSchema.safeParse(row.payload_json);
      if (!skill || !parsed.success || !isUsableQuestion(parsed.data)) return [];
      return [{
        id: row.id, skillNodeId: skill.id, difficulty: row.difficulty,
        subject, grade: skill.grade_equivalent, tier: skill.tier, payload: parsed.data,
      }];
    }),
  };
}

async function chooseNextItem(
  db: Admin, learner: string, duration: OutclassDiagnosticDuration, state: RunnerState, evidence: Evidence[],
): Promise<BankItem | null> {
  const subject = nextDiagnosticSubject(diagnosticBudgets(duration, state.focus, state.assessedSubjects), evidence);
  if (!subject) return null;
  const history = evidence.filter(response => response.subject === subject);
  const theta = subjectEstimates(state.priors, history)[subject].theta;
  const { skills, items } = await subjectBank(db, subject);
  const fallback = selectAdaptiveItem(items, theta, state.reportedGrade, history, duration);
  if (!fallback || (history.length > 0 && Math.abs(fallback.difficulty - theta) > 0.5)) {
    const provider = createGenerationProvider();
    const target = [...skills].sort((left, right) => Math.abs(left.irt_difficulty - theta)
      - Math.abs(right.irt_difficulty - theta)
      || Math.abs(left.grade_equivalent - (state.reportedGrade ?? 9)) - Math.abs(right.grade_equivalent - (state.reportedGrade ?? 9))
      || left.id.localeCompare(right.id))[0];
    if (provider && target) {
      const { data: allowed } = await db.rpc("outclass_take_generation_request", { learner_id: learner });
      if (allowed) {
        try {
          const generated = await generateQuestion(db, {
            subject_id: subject, skill_node_id: target.id, target_difficulty: theta,
            exclude_item_ids: history.map(response => response.item_id),
          }, provider);
          const item = await findItem(db, generated.id, true);
          if (item && !history.some(response => response.item_id === item.id)) return item;
        } catch {
          // Seed questions stay available when live generation is unavailable.
        }
      }
    }
  }

  if (!fallback) throw new DiagnosticError(503, "This subject is temporarily out of questions. Your progress is saved.");
  return fallback;
}

async function renderView(db: Admin, row: OutclassDiagnosticSession, state = stateSchema.parse(row.runner_state)): Promise<DiagnosticView> {
  if (row.duration_minutes === 3) throw new DiagnosticError(404, "Diagnostic not found.");
  const responses = getAnswers(row);
  const completed = row.status === "completed";
  const [item, profile] = await Promise.all([
    state.questionId && !completed ? findItem(db, state.questionId) : null,
    completed ? db.from("outclass_profiles").select("learning_velocity").eq("user_id", row.user_id).maybeSingle() : null,
  ]);
  const recentSubject = responses.findLast(response => response.subject === item?.subject);
  const now = Date.now();
  const limitMs = row.duration_minutes * 60_000;
  const elapsedMs = elapsedDiagnosticTime(state.clock, now, limitMs);
  return {
    id: row.id,
    revision: row.runner_revision,
    duration: row.duration_minutes,
    budget: diagnosticBudgets(row.duration_minutes, state.focus, state.assessedSubjects),
    counts: mapSubjects(subject => responses.filter(response => response.subject === subject).length),
    reportedGrade: state.reportedGrade,
    remainingMs: limitMs - elapsedMs,
    running: !!item && !completed && diagnosticClockRunning(state.clock, now),
    breakRemainingMs: state.breakUntilMs === null ? null : Math.max(0, state.breakUntilMs - now),
    completed,
    question: item ? {
      id: item.id, subject: item.subject, prompt: item.payload.prompt, options: item.payload.options,
      rising: diagnosticTierRising(recentSubject?.tier, item.tier),
      ...(item.payload.mentalMathOnly === true && { mentalMathOnly: true }),
    } : null,
    result: completed ? {
      scores: diagnosticScoresSchema.parse(row.subject_scores_json),
      velocity: profile?.data?.learning_velocity ?? 0,
    } : null,
  };
}

export async function getDiagnosticView(
  learner: string, lookup: { id: string } | { duration: OutclassDiagnosticDuration },
) {
  const db = requireDb();
  const row = await findSession(db, learner, lookup);
  return row ? renderView(db, row) : null;
}

async function startDiagnostic(db: Admin, learner: string, duration: OutclassDiagnosticDuration) {
  const existing = await findSession(db, learner, { duration });
  if (existing) return renderView(db, existing);
  const [{ data: profile, error: profileError }, subjects] = await Promise.all([
    db.from("outclass_profiles").select("current_grade,focus_subjects,imported_subject_priors")
      .eq("user_id", learner).maybeSingle(),
    getOutclassSubjects(),
  ]);
  if (profileError) throw profileError;
  const assessedSubjects = assessmentSubjects(subjects).map(subject => subject.id);
  if (!assessedSubjects.length) throw new DiagnosticError(503, "The diagnostic has no available subjects.");
  const reportedGrade = profile?.current_grade ?? null;
  const imported = importedScores.safeParse(profile?.imported_subject_priors);
  const state: RunnerState = {
    version: 1, reportedGrade,
    priors: initialDiagnosticTheta(reportedGrade, imported.data ?? {}),
    focus: profile?.focus_subjects ?? [],
    assessedSubjects,
    questionId: null, clock: { elapsedMs: 0, activeSinceMs: null },
    breakUntilMs: null, lastBreakAt: 0,
  };
  const item = await chooseNextItem(db, learner, duration, state, []);
  if (!item) throw new DiagnosticError(503, "The diagnostic has no available questions.");
  state.questionId = item.id;
  state.clock.activeSinceMs = Date.now();
  const { data, error } = await db.from("outclass_diagnostic_sessions")
    .insert({ user_id: learner, duration_minutes: duration, runner_state: state }).select("*").single();
  if (error?.code === "23505") {
    const winner = await findSession(db, learner, { duration });
    if (winner) return renderView(db, winner);
  }
  if (error) throw error;
  return renderView(db, data);
}

async function saveDiagnostic(
  db: Admin, row: OutclassDiagnosticSession, state: RunnerState, responses: DiagnosticResponse[],
) {
  const { data, error } = await db.from("outclass_diagnostic_sessions")
    .update({ runner_revision: row.runner_revision + 1, runner_state: state, responses_json: responses })
    .eq("user_id", row.user_id).eq("id", row.id).eq("status", "in_progress")
    .eq("runner_revision", row.runner_revision).select("*").maybeSingle();
  if (error) throw error;
  return data ? renderView(db, data) : restoreLaterRevision(db, row);
}

async function restoreLaterRevision(db: Admin, row: OutclassDiagnosticSession) {
  const latest = await findSession(db, row.user_id, { id: row.id });
  if (!latest) throw new DiagnosticError(404, "Diagnostic not found.");
  return renderView(db, latest);
}

async function skillResults(db: Admin, learner: string, scores: SubjectRecord<SubjectEstimate>, evidence: Evidence[]): Promise<SkillOutcome[]> {
  const answered = evidence.filter(response => response.correct !== null);
  const skillIds = [...new Set(answered.map(response => response.skill_node_id))];
  if (!skillIds.length) return [];
  const { data, error } = await db.from("outclass_user_skill_states")
    .select("skill_node_id,mastery_prob,status").eq("user_id", learner).in("skill_node_id", skillIds);
  if (error) throw error;
  const existing = new Map(data.map(state => [state.skill_node_id, state]));
  const outcomes = new Map<string, SkillOutcome>();

  for (const response of answered) {
    const skillId = response.skill_node_id;
    const old = existing.get(skillId);
    if (old?.status === "mastered") continue;
    const theta = scores[response.subject].theta;
    const baseline = 0.43 + 0.28 * itemSuccessProbability(theta, response.difficulty);
    const prior = outcomes.get(skillId)?.mastery_prob ?? Math.max(baseline, old?.mastery_prob ?? 0);
    const masteredLikelihood = response.correct ? 0.92 : 0.08;
    const learningLikelihood = response.correct ? 0.25 : 0.75;
    const numerator = prior * masteredLikelihood;
    const mastery = numerator / (numerator + (1 - prior) * learningLikelihood);

    outcomes.set(skillId, {
      skill_node_id: skillId, mastery_prob: mastery, irt_theta: theta,
      status: mastery >= 0.85 ? "mastered" : mastery >= 0.4 ? "in_progress" : "gap",
    });
  }
  return [...outcomes.values()];
}

async function completeDiagnostic(
  db: Admin, row: OutclassDiagnosticSession, state: RunnerState,
  responses: DiagnosticResponse[], evidence?: Evidence[],
) {
  const finalEvidence = evidence ?? await historyEvidence(db, responses);
  const scores = subjectEstimates(state.priors, finalEvidence);
  const skills = await skillResults(db, row.user_id, scores, finalEvidence);
  const finalState: RunnerState = {
    ...state, questionId: null, breakUntilMs: null,
    clock: { ...state.clock, activeSinceMs: null },
  };
  const { error } = await db.rpc("outclass_complete_diagnostic", {
    learner_id: row.user_id, session_id: row.id, expected_revision: row.runner_revision,
    final_state: finalState, final_responses: responses, final_scores: scores, skill_results: skills,
  });
  if (error) throw error;
  return restoreLaterRevision(db, row);
}

export async function performDiagnosticAction(learner: string, action: DiagnosticAction) {
  const db = requireDb();
  if (action.action === "start") return startDiagnostic(db, learner, action.duration);
  const row = await findSession(db, learner, { id: action.sessionId });
  if (!row) throw new DiagnosticError(404, "Diagnostic not found.");
  const state = stateSchema.parse(row.runner_state);
  if (row.status !== "in_progress" || row.runner_revision !== action.revision) return renderView(db, row, state);

  const now = Date.now();
  const limitMs = row.duration_minutes * 60_000;
  const running = diagnosticClockRunning(state.clock, now);
  const responses = getAnswers(row);
  state.clock = settleDiagnosticClock(state.clock, now, limitMs, running);
  if (state.clock.elapsedMs >= limitMs) return completeDiagnostic(db, row, state, responses);

  if (action.action === "pause") {
    state.clock.activeSinceMs = null;
    return saveDiagnostic(db, row, state, responses);
  }
  if (action.action === "resume") {
    if (state.breakUntilMs !== null && state.breakUntilMs > now) return renderView(db, row);
    const item = state.questionId ? await findItem(db, state.questionId) : null;
    if (!item) {
      const evidence = await historyEvidence(db, responses);
      const replacement = await chooseNextItem(db, learner, row.duration_minutes, state, evidence);
      if (!replacement) return completeDiagnostic(db, row, state, responses, evidence);
      state.questionId = replacement.id;
    }
    state.breakUntilMs = null;
    state.clock.activeSinceMs = Date.now();
    return saveDiagnostic(db, row, state, responses);
  }
  if (action.action === "tick") return saveDiagnostic(db, row, state, responses);

  if (action.action === "back") {
    const previous = responses.pop();
    if (!previous) return renderView(db, row);
    state.questionId = previous.item_id;
    if (state.breakUntilMs !== null) {
      state.breakUntilMs = null;
      state.clock.activeSinceMs = null;
    }
    return saveDiagnostic(db, row, state, responses);
  }

  if (state.breakUntilMs !== null || !running || action.itemId !== state.questionId) return renderView(db, row, state);
  const item = await findItem(db, action.itemId);
  if (!item) {
    state.clock.activeSinceMs = null;
    return saveDiagnostic(db, row, state, responses);
  }
  const answer: DiagnosticResponse = {
    item_id: item.id, skill_node_id: item.skillNodeId, subject: item.subject,
    difficulty: item.difficulty, tier: item.tier, choice: action.choice,
  };
  responses.push(answer);
  const evidence = await historyEvidence(db, responses.slice(0, -1));
  evidence.push({ ...answer, correct: action.choice === null ? null : action.choice === item.payload.correctIndex });
  const next = await chooseNextItem(db, learner, row.duration_minutes, state, evidence);
  if (!next) return completeDiagnostic(db, row, state, responses, evidence);
  state.questionId = next.id;
  state.clock.activeSinceMs = Date.now();
  if (shouldTakeDiagnosticBreak(row.duration_minutes, responses.length, state.lastBreakAt)) {
    state.lastBreakAt = responses.length;
    state.breakUntilMs = state.clock.activeSinceMs + DIAGNOSTIC_BREAK_MS;
    state.clock.activeSinceMs = null;
  }
  return saveDiagnostic(db, row, state, responses);
}
