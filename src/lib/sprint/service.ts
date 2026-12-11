import "server-only";

import { placementOrder } from "@/lib/outclass/adaptive-order";
import { curriculumPosition, diagnosticBank, materializeProbe, varyPresentation } from "@/lib/outclass/diagnostic-bank";
import { promptKey } from "@/lib/outclass/option-order";
import { randomBytes, randomUUID } from "node:crypto";
import {
  gradeWindow, initialDiagnosticTheta, mapSubjects, nextDiagnosticSubject, selectAdaptiveItem, subjectEstimates, withinWindow,
} from "@/lib/outclass/adaptive";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects } from "@/lib/outclass/subjects";
import { getPublicSkillMap } from "@/lib/pilot-diagnostic";
import { SPRINT_SHARE_TOKEN, type SprintAnswer, type SprintAttempt, type SprintCommand,
  type SprintProgress, type SprintPublicMap, type SprintQuestion, type SprintResult, type SprintState,
} from "./contract";
import { createSprint, readOpenSprint, readOwnedSprint, readPublicSprint, updateSprint } from "./store";

const sprintStaleMs = 20 * 60_000;
const sprintBudgetMs = 180_000;
const optionalQuestionMs = 12_000;

export class SprintError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function elapsedMs(attempt: SprintAttempt, now: Date) {
  return Math.max(0, (attempt.completed_at ? Date.parse(attempt.completed_at) : now.getTime()) - Date.parse(attempt.created_at));
}

export function optionalSprintProbes(subjects: number, elapsed: number) {
  return Math.min(subjects, Math.max(0, Math.floor((sprintBudgetMs - elapsed) / optionalQuestionMs)));
}

function totalQuestions(state: SprintState) {
  return state.subjects.length * 2 + (state.extraQuestions ?? 0);
}

export function sprintProgress(attempt: SprintAttempt, now: Date, reset = false): SprintProgress {
  const { question } = attempt.state;
  return {
    id: attempt.id,
    revision: attempt.version,
    question: question ? {
      id: question.id, prompt: question.prompt, options: question.options, mentalMathOnly: question.mentalMathOnly,
      subjectTitle: attempt.state.subjects.find(subject => subject.id === question.subject)?.title ?? question.subject,
    } : null,
    completed: Boolean(attempt.completed_at),
    sampled: attempt.state.responses.length,
    total: totalQuestions(attempt.state),
    elapsedSeconds: Math.floor(elapsedMs(attempt, now) / 1000),
    idleRemainingMs: attempt.completed_at ? 0 : Math.max(0, sprintStaleMs - (now.getTime() - Date.parse(attempt.updated_at))),
    ...(reset && { reset: true }),
  };
}

function subjectGrades(state: SprintState) {
  return subjectEstimates(initialDiagnosticTheta(state.grade, {}), state.responses);
}

export function scoreSprint(state: SprintState, durationMs: number): SprintResult {
  const estimates = subjectGrades(state);
  const subjects = Object.fromEntries(state.subjects.map(({ id, title }) => {
    const grade = estimates[id].grade_equivalent;
    const score = grade === null ? null : Math.round(100 * grade / MAX_OUTCLASS_GRADE);
    return [id, { title, grade, score }];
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

async function nextQuestion(attemptId: string, state: SprintState): Promise<SprintQuestion | null> {
  const db = createOutclassAdminClient();
  if (!db) throw new SprintError(503, "The 3-minute check is temporarily unavailable.");
  const active = new Set(state.subjects.map(subject => subject.id));
  const perSubject = state.responses.length < state.subjects.length * 2 ? 2 : 3;
  const budget = mapSubjects(subject => active.has(subject) ? perSubject : 0);
  const estimates = subjectGrades(state);
  for (let subject = nextDiagnosticSubject(budget, state.responses); subject; subject = nextDiagnosticSubject(budget, state.responses)) {
    budget[subject] = 0;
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
    const theta = estimates[subject].theta;
    const window = gradeWindow(theta, state.grade, history);
    const nearby = nodes.filter(node => withinWindow(node.grade_equivalent, node.tier, window));
    if (!nearby.length) continue;
    const { data: rows, error } = await db.from("outclass_item_bank")
      .select("id,skill_node_id,difficulty,payload_json,generation_key,is_selectable")
      .eq("item_type", "mcq").eq("is_ai_generated", false)
      .in("skill_node_id", nearby.map(node => node.id)).order("id");
    if (error) throw error;
    const pool = diagnosticBank(nearby, rows, "sprint").filter(item => !seen.has(promptKey(item.payload.prompt)));
    const recent = new Set(past.slice(-2).map(item => promptKey(item.options[item.correctIndex])));
    varyPresentation(pool, attemptId, new Set(), recent);
    const select = (items: typeof pool) => selectAdaptiveItem(items, theta, state.grade, history, 10);
    const candidate = select(pool);
    if (!candidate) continue;
    const item = await materializeProbe(db, candidate) ?? select(pool.filter(q => !q.draft));
    if (!item) continue;
    const { id, skillNodeId, grade, tier, difficulty, payload } = item;
    const { prompt, explanation, correctIndex, options } = payload;
    const order = placementOrder(attemptId, state.responses.length, id, correctIndex, options.length);
    return {
      id, skillNodeId, subject, grade, tier, difficulty, prompt, explanation, skillTitle: bySkill.get(skillNodeId)!.title,
      options: order.map(i => options[i]), correctIndex: order.indexOf(correctIndex), mentalMathOnly: payload.mentalMathOnly === true,
    };
  }
  return null;
}

async function newSprintState(id: string, grade: number, challengeToken: string | null): Promise<SprintState> {
  const subjects = assessmentSubjects(await getOutclassSubjects());
  if (!subjects.length) throw new SprintError(503, "No subjects are available for this check.");
  const state: SprintState = { grade, challengeToken, subjects, question: null, responses: [], extraQuestions: null };
  const question = await nextQuestion(id, state);
  if (!question) throw new SprintError(503, "No questions are available at this level.");
  return { ...state, question };
}

function isIdle(attempt: SprintAttempt, now: Date) {
  return !attempt.completed_at && now.getTime() - Date.parse(attempt.updated_at) >= sprintStaleMs;
}

async function currentAttempt(attempt: SprintAttempt) {
  const latest = await readOwnedSprint(attempt.id, attempt.owner_hash);
  if (!latest) throw new SprintError(404, "This check is unavailable in this browser.");
  return latest;
}

async function resetSprint(attempt: SprintAttempt, now: Date) {
  const state = await newSprintState(attempt.id, attempt.state.grade, attempt.state.challengeToken);
  const timestamp = now.toISOString();
  const updated = await updateSprint(attempt, { state, created_at: timestamp, updated_at: timestamp });
  return updated ? sprintProgress(updated, now, true) : sprintProgress(await currentAttempt(attempt), now);
}

export async function startSprint(
  owner: string, { grade, challengeToken }: Extract<SprintCommand, { action: "start" }>, now: Date,
) {
  const open = await readOpenSprint(owner);
  if (open) return isIdle(open, now) ? resetSprint(open, now) : sprintProgress(open, now);
  if (challengeToken) {
    const challenge = SPRINT_SHARE_TOKEN.test(challengeToken)
      ? await readPublicSprint(challengeToken) : await getPublicSkillMap(challengeToken);
    if (!challenge) challengeToken = null;
  }
  const id = randomUUID();
  const state = await newSprintState(id, grade, challengeToken);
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
  action: "read" | "answer" | "back";
}>, now: Date) {
  if (isIdle(attempt, now)) return { progress: await resetSprint(attempt, now), stale: false };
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
  const extraQuestions = state.extraQuestions ?? (responses.length >= state.subjects.length * 2
    ? optionalSprintProbes(state.subjects.length, elapsed) : null);
  const next = { ...state, responses, extraQuestions, question: null };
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
