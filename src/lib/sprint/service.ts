import "server-only";

import { placementOrder } from "@/lib/outclass/adaptive-order";
import { curriculumPosition, diagnosticBank, materializeProbe, varyPresentation } from "@/lib/outclass/diagnostic-bank";
import { promptKey } from "@/lib/outclass/option-order";
import { randomBytes, randomUUID } from "node:crypto";
import { initialDiagnosticTheta, mapSubjects, subjectEstimates } from "@/lib/outclass/adaptive";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects } from "@/lib/outclass/subjects";
import { getPublicSkillMap } from "@/lib/pilot-diagnostic";
import { SPRINT_SHARE_TOKEN, sprintLimits, type SprintAnswer, type SprintAttempt, type SprintCommand,
  type SprintProgress, type SprintPublicMap, type SprintQuestion, type SprintResult, type SprintState,
} from "./contract";
import { createSprint, readOpenSprint, readOwnedSprint, readPublicSprint, recentSprintItems, updateSprint } from "./store";
import { estimateSprintSubject, selectSprintItem, sprintWindow } from "./placement";

export class SprintError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function elapsedMs(attempt: SprintAttempt, now: Date) {
  return Math.max(0, (attempt.completed_at ? Date.parse(attempt.completed_at) : now.getTime()) - Date.parse(attempt.created_at));
}

function coreTotal(state: SprintState) {
  return state.subjects.length * sprintLimits[state.mode ?? "quick"].core;
}

function canFinish(state: SprintState) {
  return state.responses.length >= coreTotal(state) && state.responses.some(item => item.correct !== null);
}

function totalQuestions(state: SprintState) {
  return state.subjects.length * sprintLimits[state.mode ?? "quick"].max;
}

export function sprintProgress(attempt: SprintAttempt, now: Date): SprintProgress {
  const { question } = attempt.state;
  return {
    id: attempt.id,
    mode: attempt.state.mode ?? "quick",
    coreTotal: coreTotal(attempt.state),
    revision: attempt.version,
    question: question ? {
      id: question.id, prompt: question.prompt, options: question.options, mentalMathOnly: question.mentalMathOnly,
      subjectTitle: attempt.state.subjects.find(subject => subject.id === question.subject)?.title ?? question.subject,
    } : null,
    completed: Boolean(attempt.completed_at),
    sampled: attempt.state.responses.length,
    total: attempt.completed_at ? attempt.state.responses.length : totalQuestions(attempt.state),
    canFinish: !attempt.completed_at && canFinish(attempt.state),
    elapsedSeconds: Math.floor(elapsedMs(attempt, now) / 1000),
  };
}

function subjectGrades(state: SprintState) {
  if (!state.mode) return subjectEstimates(initialDiagnosticTheta(state.grade, {}), state.responses);
  return mapSubjects(subject => estimateSprintSubject(state.grade, state.responses.filter(item => item.subject === subject)));
}

export function scoreSprint(state: SprintState, durationMs: number): SprintResult {
  const estimates = subjectGrades(state);
  const subjects = Object.fromEntries(state.subjects.map(({ id, title }) => {
    const { grade_equivalent: grade, grade_range, confidence } = estimates[id];
    const score = grade === null ? null : Math.round(100 * grade / MAX_OUTCLASS_GRADE);
    return [id, { title, grade, score, ...(state.mode && { range: grade_range, confidence }) }];
  }));
  const signal = state.subjects.filter(({ id }) => estimates[id].grade_equivalent !== null)
    .sort((first, second) =>
      (estimates[second.id].grade_equivalent ?? 0) - (estimates[first.id].grade_equivalent ?? 0)
      || estimates[second.id].correct_count - estimates[first.id].correct_count)[0]?.id ?? null;
  return {
    schema_version: 2, subjects, signal, sampled: state.responses.length, responses: state.responses,
    correctCount: state.responses.filter(answer => answer.correct === true).length,
    missedCount: state.responses.filter(answer => answer.correct === false).length,
    durationSeconds: Math.round(durationMs / 1000), grade: state.grade,
  };
}

export function sprintSubjectOrder(state: SprintState) {
  const limits = sprintLimits[state.mode ?? "quick"];
  const optional = state.responses.length >= coreTotal(state);
  const estimates = optional ? subjectGrades(state) : undefined;
  // Keep coverage balanced. Within each optional round, first fill gaps in
  // the evidence, then prioritize wider estimates in case the learner stops.
  return state.subjects.map(({ id }) => {
    const count = state.responses.filter(item => item.subject === id).length;
    const estimate = estimates?.[id];
    const priority = !estimate ? 0 : estimate.grade_equivalent === null ? Number.MAX_VALUE : estimate.standard_error;
    return { id, count, priority };
  }).filter(subject => subject.count < (optional ? limits.max : limits.core))
    .sort((a, b) => a.count - b.count || b.priority - a.priority)
    .map(subject => subject.id);
}

async function nextQuestion(attemptId: string, state: SprintState): Promise<SprintQuestion | null> {
  const db = createOutclassAdminClient();
  if (!db) throw new SprintError(503, "The skill check is temporarily unavailable.");
  for (const subject of sprintSubjectOrder(state)) {
    const past = state.responses.filter(response => response.subject === subject);
    const seen = new Set(past.map(item => promptKey(item.prompt)));
    const { data: nodes, error: nodeError } = await db.from("outclass_skill_nodes")
      .select("id,title,slug,subject_id,grade_equivalent,irt_difficulty,tier,prerequisite_ids").eq("subject_id", subject);
    if (nodeError) throw nodeError;
    if (!nodes.length) continue;
    const bySkill = new Map(nodes.map(skill => [skill.id, skill]));
    const history = past.map(response => {
      const skill = bySkill.get(response.skill_node_id);
      return skill ? { ...response, ...curriculumPosition(skill) } : response;
    });
    const { min, max } = sprintWindow(state.grade, history);
    const nearby = nodes.filter(node => node.grade_equivalent >= min && node.grade_equivalent <= max);
    if (!nearby.length) continue;
    const { data: rows, error } = await db.from("outclass_item_bank")
      .select("id,skill_node_id,difficulty,payload_json,generation_key,is_selectable")
      .eq("item_type", "mcq").eq("is_ai_generated", false)
      .in("skill_node_id", nearby.map(node => node.id)).order("id");
    if (error) throw error;
    const pool = diagnosticBank(nearby, rows, "sprint").filter(item => !seen.has(promptKey(item.payload.prompt)));
    const recent = new Set(past.slice(-2).map(item => promptKey(item.options[item.correctIndex])));
    varyPresentation(pool, attemptId, new Set(state.priorItemIds), recent);
    const select = (items: typeof pool) => selectSprintItem(items, state.grade, history);
    const candidate = select(pool);
    if (!candidate) continue;
    const item = await materializeProbe(db, candidate) ?? select(pool.filter(q => !q.draft));
    if (!item) continue;
    const { id, skillNodeId, grade, tier, difficulty, payload } = item;
    const { prompt, explanation, correctIndex, options } = payload;
    const order = placementOrder(attemptId, state.responses.length, id, correctIndex, options.length);
    return {
      id, skillNodeId, subject, grade, tier, strandId: item.strandId, difficulty, prompt, explanation, skillTitle: bySkill.get(skillNodeId)!.title,
      options: order.map(i => options[i]), correctIndex: order.indexOf(correctIndex), mentalMathOnly: payload.mentalMathOnly === true,
    };
  }
  return null;
}

type Start = Extract<SprintCommand, { action: "start" }>;

async function newSprintState(id: string, owner: string, { grade, challengeToken, mode = "quick", subject }: Start): Promise<SprintState> {
  const [catalog, priorItemIds] = await Promise.all([getOutclassSubjects(), recentSprintItems(owner)]);
  const subjects = assessmentSubjects(catalog).filter(item => mode !== "focused" || item.id === subject);
  if (!subjects.length) throw new SprintError(503, "No subjects are available for this check.");
  const limits = sprintLimits[mode];
  const state: SprintState = { grade, challengeToken, subjects, mode, priorItemIds, question: null, responses: [],
    extraQuestions: subjects.length * (limits.max - limits.core) };
  const question = await nextQuestion(id, state);
  if (!question) throw new SprintError(503, "No questions are available at this level.");
  return { ...state, question };
}

async function currentAttempt(attempt: SprintAttempt) {
  const latest = await readOwnedSprint(attempt.id, attempt.owner_hash);
  if (!latest) throw new SprintError(404, "This check is unavailable in this browser.");
  return latest;
}

export async function startSprint(
  owner: string, { challengeToken, ...input }: Start, now: Date,
) {
  const open = await readOpenSprint(owner);
  if (open) return sprintProgress(open, now);
  if (challengeToken) {
    const challenge = SPRINT_SHARE_TOKEN.test(challengeToken)
      ? await readPublicSprint(challengeToken) : await getPublicSkillMap(challengeToken);
    if (!challenge) challengeToken = null;
  }
  const id = randomUUID();
  const state = await newSprintState(id, owner, { ...input, challengeToken });
  const timestamp = now.toISOString();
  const attempt = await createSprint({
    id, owner_hash: owner, schema_version: 2, created_at: timestamp, updated_at: timestamp,
    completed_at: null, version: 0, state, result_json: null, share_token: null, public_snapshot: null,
  });
  return sprintProgress(attempt, now);
}

function readPrevious(answer: SprintAnswer): SprintQuestion {
  const { item_id, skill_node_id, itemGrade, choice: _choice, correct: _correct, responseMs: _time, ...item } = answer;
  return { ...item, id: item_id, skillNodeId: skill_node_id, grade: itemGrade };
}

export async function continueSprint(attempt: SprintAttempt, input: Extract<SprintCommand, {
  action: "read" | "answer" | "back" | "finish";
}>, now: Date) {
  const state = attempt.state;
  if (input.action === "read") return { progress: sprintProgress(attempt, now), stale: false };
  if (attempt.completed_at || input.revision !== attempt.version
    || (input.action === "answer" && input.questionId !== state.question?.id)) {
    return { progress: sprintProgress(attempt, now), stale: true };
  }

  const updated_at = now.toISOString();
  const save = async (next: SprintState, result: SprintResult | null = null) => {
    const updated = await updateSprint(attempt, { state: next, updated_at, ...(result && { result_json: result, completed_at: updated_at }) });
    return updated ? { progress: sprintProgress(updated, now), stale: false }
      : { progress: sprintProgress(await currentAttempt(attempt), now), stale: true };
  };
  if (input.action === "finish") {
    if (!canFinish(state)) throw new SprintError(400, "Complete the first round and answer at least one question before finishing.");
    const next = { ...state, question: null };
    return save(next, scoreSprint(next, elapsedMs(attempt, now)));
  }
  if (input.action === "back") {
    const previous = state.responses.at(-1);
    return previous ? save({ ...state, responses: state.responses.slice(0, -1), question: readPrevious(previous) })
      : { progress: sprintProgress(attempt, now), stale: false };
  }
  if (!state.question) throw new SprintError(409, "Reload this check before answering.");

  const { id, skillNodeId, grade, ...item } = state.question;
  const response: SprintAnswer = {
    ...item, item_id: id, skill_node_id: skillNodeId, itemGrade: grade,
    choice: input.choice, correct: input.choice === null ? null : input.choice === item.correctIndex,
    responseMs: Math.max(0, now.getTime() - Date.parse(attempt.updated_at)),
  };
  const responses = [...state.responses, response];
  const elapsed = elapsedMs(attempt, now);
  const next = { ...state, responses, question: null };
  if (responses.length >= totalQuestions(next)) return save(next, scoreSprint(next, elapsed));
  const question = await nextQuestion(attempt.id, next);
  return question ? save({ ...next, question }) : save(next, scoreSprint(next, elapsed));
}

export async function shareSprint(attempt: SprintAttempt) {
  if (!attempt.result_json) throw new SprintError(409, "Finish your check before sharing it.");
  if (attempt.share_token) return attempt.share_token;
  const { schema_version, subjects, sampled, signal } = attempt.result_json;
  const share_token = "sprint_" + randomBytes(24).toString("base64url");
  const public_snapshot: SprintPublicMap = { token: share_token, schema_version, subjects, sampled, signal };
  const updated = await updateSprint(attempt, { share_token, public_snapshot });
  const token = updated?.share_token ?? (await currentAttempt(attempt)).share_token;
  if (!token) throw new SprintError(409, "Your map changed. Try sharing it again.");
  return token;
}
