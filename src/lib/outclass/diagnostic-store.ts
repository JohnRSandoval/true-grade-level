import "server-only";

import { randomUUID } from "node:crypto";
import { optionOrder, promptKey } from "./option-order";
import { learnerSkillStates } from "./skill-evidence";
import { placementOrder } from "./adaptive-order";
import { curriculumPosition, diagnosticBank, diagnosticExhibit, materializeProbe, varyPresentation, type BankItem } from "./diagnostic-bank";
import { diagnosticNextSteps } from "./diagnostic-next";
import { diagnosticOutcomes } from "./diagnostic-mastery";
import { strandFor } from "./strands";
import { gradeToPriorTheta } from "./grades";
import { z } from "zod";
import {
  diagnosticBudgets, diagnosticClockRunning, diagnosticTierRising,
  elapsedDiagnosticTime, initialDiagnosticTheta, mapSubjects, nextDiagnosticSubject,
  selectAdaptiveItem, settleDiagnosticClock, shouldTakeDiagnosticBreak, subjectEstimates,
  gradeWindow, subjectProbeWindow, withinWindow, type DiagnosticResponse, type Evidence,
  type SubjectEstimate, type SubjectRecord,
} from "./adaptive";
import { createOutclassAdminClient } from "./admin";
import {
  diagnosticResponseSchema, diagnosticScoresSchema, type DiagnosticAction, type DiagnosticView,
} from "./diagnostic-contract";
import { createGenerationProvider } from "./generation/provider";
import { balancedQuestion, isUsableQuestion, questionSchema, subjectIds } from "./generation/schemas";
import { generateQuestion } from "./generation/service";
import { getOutclassSubjects } from "./subject-store";
import { assessmentSubjects } from "./subjects";
import type { SkillOutcome } from "./achievements";
import type {
  OutclassDiagnosticDuration, OutclassDiagnosticSession, OutclassSubjectId,
} from "./types";

type Admin = NonNullable<ReturnType<typeof createOutclassAdminClient>>;

const stateSchema = z.object({
  version: z.literal(1),
  presentationSeed: z.uuid().optional(),
  independentOrder: z.boolean().optional(),
  startingGrades: z.partialRecord(z.enum(subjectIds), z.number().min(0).max(18)).optional(),
  priorItems: z.array(z.string()).max(96).optional(),
  reportedGrade: z.number().min(0).max(18).nullable(),
  priors: z.record(z.enum(subjectIds), z.number().min(-3).max(3)),
  focus: z.array(z.enum(subjectIds)),
  assessedSubjects: z.array(z.enum(subjectIds)).min(1).optional(),
  onlySubject: z.enum(subjectIds).optional(),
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
  db: Admin, learner: string, lookup: { id: string } | { duration: OutclassDiagnosticDuration; subject?: OutclassSubjectId },
) {
  let query = db.from("outclass_diagnostic_sessions").select("*")
    .eq("user_id", learner).contains("runner_state", { version: 1 });
  if ("id" in lookup) query = query.eq("id", lookup.id);
  else {
    query = query.eq("status", "in_progress").eq("duration_minutes", lookup.duration);
    query = lookup.subject ? query.contains("runner_state", { version: 1, onlySubject: lookup.subject })
      : query.is("runner_state->>onlySubject", null);
  }
  const { data, error } = await query.order("started_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data && data.duration_minutes !== 3 ? { ...data, duration_minutes: data.duration_minutes } : null;
}

async function findItem(db: Admin, itemId: string, forSelection = false): Promise<BankItem | null> {
  let query = db.from("outclass_item_bank")
    .select("id,generation_key,skill_node_id,difficulty,payload_json,node:outclass_skill_nodes!outclass_item_bank_skill_node_id_fkey(subject_id,tier,grade_equivalent)")
    .eq("id", itemId).eq("item_type", "mcq");
  // Already assigned items stay readable for active sessions, Back and scoring.
  if (forSelection) query = query.eq("is_selectable", true);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  if (!data?.node) return null;
  const parsed = questionSchema.safeParse(data.payload_json);
  if (!parsed.success || !isUsableQuestion(parsed.data)) return null;
  if (forSelection && !balancedQuestion(parsed.data)) return null;
  return {
    id: data.id, skillNodeId: data.skill_node_id, difficulty: data.difficulty,
    subject: data.node.subject_id, grade: data.node.grade_equivalent, tier: data.node.tier,
    payload: parsed.data, generationKey: data.generation_key,
  };
}

async function historyEvidence(db: Admin, responses: readonly DiagnosticResponse[]): Promise<Evidence[]> {
  const ids = responses.map(response => response.item_id);
  if (!ids.length) return [];
  const { data, error } = await db.from("outclass_item_bank").select("id,payload_json").in("id", ids);
  if (error) throw error;
  const questionById = new Map(data.flatMap(row => {
    const question = questionSchema.safeParse(row.payload_json);
    return question.success ? [[row.id, question.data] as const] : [];
  }));

  return responses.map(response => {
    const question = questionById.get(response.item_id);
    return {
      ...response,
      prompt: question?.prompt,
      correct: response.choice === null || !question ? null : response.choice === question.correctIndex,
    };
  });
}

async function chooseNextItem(
  db: Admin, learner: string, duration: OutclassDiagnosticDuration, state: RunnerState, evidence: Evidence[],
): Promise<BankItem | null> {
  const budget = diagnosticBudgets(duration, state.focus, state.assessedSubjects, state.onlySubject);
  const estimates = subjectEstimates(state.priors, evidence);
  const prior = new Set(state.priorItems);
  for (let subject = nextDiagnosticSubject(budget, evidence); subject; subject = nextDiagnosticSubject(budget, evidence)) {
    budget[subject] = 0;
    const { data: skills, error: skillError } = await db.from("outclass_skill_nodes")
      .select("id,slug,subject_id,tier,grade_equivalent,irt_difficulty,prerequisite_ids").eq("subject_id", subject);
    if (skillError) throw skillError;
    const byId = new Map(skills.map(skill => [skill.id, skill]));
    const history = evidence.filter(response => response.subject === subject).map(response => {
      const skill = byId.get(response.skill_node_id);
      return skill ? { ...response, itemGrade: response.itemGrade ?? skill.grade_equivalent, ...curriculumPosition(skill) } : response;
    });
    const theta = estimates[subject].theta;
    const grade = state.startingGrades?.[subject] ?? state.reportedGrade;
    const focused = state.onlySubject === subject ? subjectProbeWindow(theta, grade, history) : undefined;
    const window = focused ?? gradeWindow(theta, grade, history);
    const nearby = skills.filter(skill => withinWindow(skill.grade_equivalent, skill.tier, window));
    if (!nearby.length) continue;
    const { data: rows, error } = await db.from("outclass_item_bank")
      .select("id,generation_key,skill_node_id,difficulty,payload_json,is_selectable")
      .eq("item_type", "mcq").in("skill_node_id", nearby.map(skill => skill.id)).order("is_ai_generated").order("id");
    if (error) throw error;
    const items = diagnosticBank(nearby, rows);
    const seenPrompts = new Set(history.map(entry => promptKey(entry.prompt ?? "")));
    const recentAnswers = new Set(history.slice(-2).flatMap(h => {
      const q = items.find(item => item.id === h.item_id)?.payload;
      return q ? [promptKey(q.options[q.correctIndex])] : [];
    }));
    const fresh = items.filter(item => !seenPrompts.has(promptKey(item.payload.prompt)));
    varyPresentation(fresh, state.presentationSeed, prior, recentAnswers);
    const select = (pool: BankItem[]) => selectAdaptiveItem(pool, theta, grade, history, duration, focused);
    const candidate = select(fresh);
    if (candidate) {
      if (!candidate.draft) return candidate;
      const stored = await materializeProbe(db, candidate);
      if (stored && stored.skillNodeId === candidate.skillNodeId && !seenPrompts.has(promptKey(stored.payload.prompt))
        && select([stored])) return stored;
      const fallback = select(fresh.filter(item => !item.draft));
      if (fallback) return fallback;
    }

    // When the local supply runs out, generate against the same graph policy.
    const target = selectAdaptiveItem(nearby.map(skill => ({
      id: skill.id, skillNodeId: skill.id, grade: skill.grade_equivalent, difficulty: skill.irt_difficulty,
      tier: skill.tier, ...curriculumPosition(skill),
    })), theta, grade, history, duration);
    const provider = createGenerationProvider();
    if (provider && target) {
      const { data: allowed } = await db.rpc("outclass_take_generation_request", { learner_id: learner });
      if (allowed) {
        try {
          const generated = await generateQuestion(db, {
            subject_id: subject, skill_node_id: target.id, target_difficulty: theta,
            // Local options were already screened. Avoid returning an older
            // version of a case from the generation service's cache.
            exclude_item_ids: [...new Set([...history.map(response => response.item_id),
              ...rows.filter(row => row.skill_node_id === target.id).map(row => row.id)])].slice(0, 120),
          }, provider);
          const item = await findItem(db, generated.id, true);
          if (!item || item.subject !== subject || !select([item])) continue;
          const key = promptKey(item.payload.prompt);
          const withdrawn = rows.some(row => !row.is_selectable && typeof row.payload_json.prompt === "string"
            && promptKey(row.payload_json.prompt) === key);
          if (!withdrawn && !seenPrompts.has(key)) return item;
        } catch {
          // Continue with another assessed subject when this level has no more material.
        }
      }
    }
  }
  return null;
}

function diagnosticOrder(item: BankItem, state: RunnerState, ordinal: number) {
  return state.presentationSeed && state.independentOrder
    ? placementOrder(state.presentationSeed, ordinal, item.id, item.payload.correctIndex, item.payload.options.length)
    : optionOrder(state.presentationSeed, ordinal, item.id, item.payload.correctIndex, item.payload.options.length);
}

const resultEvidence = z.array(z.object({
  id: z.uuid(),
  status: z.enum(["mastered", "gap", "in_progress", "unmapped"]),
  missed: z.array(z.string()).transform(prompts => prompts.length > 0),
})).max(96);

function diagnosticCatalog(db: Admin) {
  return db.from("outclass_skill_nodes").select("id,slug,title,subject_id,prerequisite_ids,grade_equivalent");
}
type Catalog = Parameters<typeof diagnosticNextSteps>[0];

// Use the completed session's evidence, even on a later visit. The recommendation
// describes this assessment and must not turn a skip into a missed skill.
async function resultSteps(db: Admin, row: OutclassDiagnosticSession, responses: DiagnosticResponse[], catalog?: Catalog) {
  const evidence = resultEvidence.safeParse(row.runner_state.skillEvidence);
  if (!evidence.success || !evidence.data.length) return [];
  const nodes = catalog ?? (await diagnosticCatalog(db)).data;
  if (!nodes) return [];
  const answered = new Map(responses.filter(r => r.choice !== null).map(r => [r.skill_node_id, r.subject]));
  const eligible = new Set(nodes.filter(n => answered.get(n.id) === n.subject_id).map(n => n.id));
  return diagnosticNextSteps(nodes, evidence.data.filter(skill => eligible.has(skill.id)));
}

async function renderView(db: Admin, row: OutclassDiagnosticSession, state = stateSchema.parse(row.runner_state),
  catalog?: Catalog): Promise<DiagnosticView> {
  if (row.duration_minutes === 3) throw new DiagnosticError(404, "Diagnostic not found.");
  const responses = getAnswers(row);
  const completed = row.status === "completed";
  const [item, profile, nextSteps] = await Promise.all([
    state.questionId && !completed ? findItem(db, state.questionId) : null,
    completed ? db.from("outclass_profiles").select("learning_velocity").eq("user_id", row.user_id).maybeSingle() : null,
    completed ? resultSteps(db, row, responses, catalog).catch(() => []) : [],
  ]);
  const recentSubject = responses.findLast(response => response.subject === item?.subject);
  const now = Date.now();
  const elapsedMs = elapsedDiagnosticTime(state.clock, now);
  return {
    id: row.id,
    revision: row.runner_revision,
    duration: row.duration_minutes,
    budget: diagnosticBudgets(row.duration_minutes, state.focus, state.assessedSubjects, state.onlySubject),
    counts: mapSubjects(subject => responses.filter(response => response.subject === subject).length),
    reportedGrade: state.reportedGrade,
    elapsedMs,
    remainingMs: Math.max(0, row.duration_minutes * 60_000 - elapsedMs),
    running: !!item && !completed && diagnosticClockRunning(state.clock, now),
    breakRemainingMs: state.breakUntilMs === null ? null : 0,
    completed,
    question: item ? {
      id: item.id, subject: item.subject, prompt: item.payload.prompt, options: diagnosticOrder(item, state, responses.length).map(i => item.payload.options[i]),
      exhibit: diagnosticExhibit(item.generationKey),
      rising: diagnosticTierRising(recentSubject?.tier, item.tier),
      ...(item.payload.mentalMathOnly === true && { mentalMathOnly: true }),
    } : null,
    result: completed ? {
      scores: diagnosticScoresSchema.parse(row.subject_scores_json),
      velocity: profile?.data?.learning_velocity ?? 0,
      ...(nextSteps.length && { nextSteps }),
    } : null,
  };
}

export async function getDiagnosticView(
  learner: string, lookup: { id: string } | { duration: OutclassDiagnosticDuration; subject?: OutclassSubjectId },
) {
  const db = requireDb();
  const row = await findSession(db, learner, lookup);
  return row ? renderView(db, row) : null;
}

async function startDiagnostic(db: Admin, learner: string, duration: OutclassDiagnosticDuration, subject?: OutclassSubjectId) {
  const existing = await findSession(db, learner, { duration, subject });
  if (existing) return renderView(db, existing);
  const [{ data: profile, error: profileError }, subjects, previous] = await Promise.all([
    db.from("outclass_profiles").select("current_grade,focus_subjects,imported_subject_priors")
      .eq("user_id", learner).maybeSingle(),
    getOutclassSubjects(),
    db.from("outclass_diagnostic_sessions").select("subject_scores_json,responses_json").eq("user_id", learner)
      .eq("status", "completed").order("completed_at", { ascending: false }).order("id").limit(1).maybeSingle(),
  ]);
  if (profileError) throw profileError;
  const available = assessmentSubjects(subjects).map(s => s.id);
  if (subject && !available.includes(subject)) throw new DiagnosticError(400, "Choose an available subject.");
  const assessedSubjects = subject ? [subject] : available;
  if (!assessedSubjects.length) throw new DiagnosticError(503, "The diagnostic has no available subjects.");
  const reportedGrade = profile?.current_grade ?? null;
  const imported = importedScores.safeParse(profile?.imported_subject_priors);
  if (previous.error) throw previous.error;
  const startingGrades: Partial<SubjectRecord<number>> = {};
  const priors = initialDiagnosticTheta(reportedGrade, imported.data ?? {});
  function takePlacements(scores: OutclassDiagnosticSession["subject_scores_json"]) {
    for (const subject of assessedSubjects) {
      if (startingGrades[subject] !== undefined) continue;
      const placement = z.object({ grade_equivalent: z.number().min(0).max(18) }).safeParse(scores[subject]).data;
      if (placement) {
        startingGrades[subject] = placement.grade_equivalent;
        priors[subject] = gradeToPriorTheta(placement.grade_equivalent);
      }
    }
  }
  if (previous.data) {
    takePlacements(previous.data.subject_scores_json);
    // A skipped subject in the latest run should keep its most recent measured placement.
    for (let offset = 1; assessedSubjects.some(s => startingGrades[s] === undefined); offset += 20) {
      const older = await db.from("outclass_diagnostic_sessions").select("subject_scores_json").eq("user_id", learner)
        .eq("status", "completed").order("completed_at", { ascending: false }).order("id").range(offset, offset + 19);
      if (older.error) throw older.error;
      for (const row of older.data) takePlacements(row.subject_scores_json);
      if (older.data.length < 20) break;
    }
  }
  const priorItems = z.array(z.object({ item_id: z.string() })).safeParse(previous.data?.responses_json).data;
  const state: RunnerState = {
    version: 1, reportedGrade,
    startingGrades, priors, presentationSeed: randomUUID(), independentOrder: true,
    priorItems: priorItems?.slice(-96).map(r => r.item_id),
    focus: profile?.focus_subjects ?? [],
    assessedSubjects, ...(subject && { onlySubject: subject }),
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
    const winner = await findSession(db, learner, { duration, subject });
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

async function restoreLaterRevision(db: Admin, row: OutclassDiagnosticSession, catalog?: Catalog) {
  const latest = await findSession(db, row.user_id, { id: row.id });
  if (!latest) throw new DiagnosticError(404, "Diagnostic not found.");
  return renderView(db, latest, undefined, catalog);
}

async function skillResults(db: Admin, learner: string, scores: SubjectRecord<SubjectEstimate>, evidence: Evidence[]): Promise<SkillOutcome[]> {
  const answered = evidence.filter(response => response.correct !== null);
  const skillIds = [...new Set(answered.map(response => response.skill_node_id))];
  if (!skillIds.length) return [];
  const { data, error } = await learnerSkillStates(db, learner, skillIds);
  if (error) throw error;
  return diagnosticOutcomes(scores, evidence, data);
}

async function completeDiagnostic(
  db: Admin, row: OutclassDiagnosticSession, state: RunnerState,
  responses: DiagnosticResponse[], evidence?: Evidence[],
) {
  const { data: nodes, error: nodeError } = await diagnosticCatalog(db);
  if (nodeError) throw nodeError;
  const byId = new Map(nodes.map(node => [node.id, node]));
  const finalEvidence = (evidence ?? await historyEvidence(db, responses)).map(response => {
    const skill = byId.get(response.skill_node_id);
    return skill ? { ...response, itemGrade: response.itemGrade ?? skill.grade_equivalent, ...curriculumPosition(skill) } : response;
  });
  const scores = subjectEstimates(state.priors, finalEvidence);
  for (const id of subjectIds) {
    scores[id].available_strands = new Set(nodes.filter(n => n.subject_id === id).map(n => strandFor(n.slug).id)).size;
  }
  const skills = await skillResults(db, row.user_id, scores, finalEvidence);
  const finalState: RunnerState = {
    ...state, questionId: null, breakUntilMs: null,
    clock: { ...state.clock, activeSinceMs: null },
  };
  const { error } = await db.rpc("outclass_complete_diagnostic", {
    learner_id: row.user_id, session_id: row.id, expected_revision: row.runner_revision,
    final_state: { ...finalState, skillEvidence: skills.map(skill => ({
      id: skill.skill_node_id, status: skill.status, probability: skill.mastery_prob,
      missed: finalEvidence.flatMap(e => e.skill_node_id === skill.skill_node_id && e.correct === false && e.prompt ? [e.prompt] : []),
    })) }, final_responses: responses, final_scores: scores, skill_results: skills,
  });
  if (error) throw error;
  return restoreLaterRevision(db, row, nodes);
}

export async function performDiagnosticAction(learner: string, action: DiagnosticAction) {
  const db = requireDb();
  if (action.action === "start") return startDiagnostic(db, learner, action.duration, action.subject);
  const row = await findSession(db, learner, { id: action.sessionId });
  if (!row) throw new DiagnosticError(404, "Diagnostic not found.");
  const state = stateSchema.parse(row.runner_state);
  if (row.status !== "in_progress" || row.runner_revision !== action.revision) return renderView(db, row, state);

  const now = Date.now();
  const running = diagnosticClockRunning(state.clock, now);
  const responses = getAnswers(row);
  state.clock = settleDiagnosticClock(state.clock, now, running);

  if (action.action === "pause") {
    state.clock.activeSinceMs = null;
    return saveDiagnostic(db, row, state, responses);
  }
  if (action.action === "resume") {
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
    difficulty: item.difficulty, tier: item.tier, itemGrade: item.grade,
    choice: action.choice === null ? null : diagnosticOrder(item, state, responses.length)[action.choice],
  };
  responses.push(answer);
  const evidence = await historyEvidence(db, responses.slice(0, -1));
  evidence.push({ ...answer, prompt: item.payload.prompt, correct: answer.choice === null ? null : answer.choice === item.payload.correctIndex });
  const next = await chooseNextItem(db, learner, row.duration_minutes, state, evidence);
  if (!next) return completeDiagnostic(db, row, state, responses, evidence);
  state.questionId = next.id;
  state.clock.activeSinceMs = Date.now();
  if (shouldTakeDiagnosticBreak(row.duration_minutes, responses.length, state.lastBreakAt)) {
    state.lastBreakAt = responses.length;
    // Keep the v1 marker. Even a break saved with a future deadline by an
    // older client can now be resumed immediately.
    state.breakUntilMs = state.clock.activeSinceMs;
    state.clock.activeSinceMs = null;
  }
  return saveDiagnostic(db, row, state, responses);
}
