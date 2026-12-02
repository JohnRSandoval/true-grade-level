import { createHash, randomBytes } from "node:crypto";
import { buildDeepDiveQueue } from "./buildDeepDiveQueue";
import { DOMAIN_ORDER, type DomainId } from "./domains";
import { evaluateDiagnosticSession, selectNextQuestion, type DiagnosticResult } from "./irt";
import { ALL_QUESTIONS, type CalibratedQuestion } from "./questions";
import { readLegacyPublicMap, readPublicSnapshot, SHARE_TOKEN } from "./pilot-storage";
import type { DiagnosticProgress, PilotAttempt, PilotResultRecord, PublicSkillMap } from "./pilot-types";
import { getDemoProfiles } from "./storage";

const SPRINT_IDLE_TIMEOUT_MS = 20 * 60 * 1000;

export function isSavedSprintExpired(attempt: PilotAttempt, now: Date): boolean {
  return !attempt.completed_at && attempt.state.mode === "sprint_12" &&
    now.getTime() - Date.parse(attempt.state.openedAt) >= SPRINT_IDLE_TIMEOUT_MS;
}

export function getNextQuestion(attempt: PilotAttempt): CalibratedQuestion | null {
  return selectNextQuestion(buildDeepDiveQueue(attempt.state.responses, attempt.state.mode).initialState);
}

export function optionOrder(attempt: PilotAttempt, question: CalibratedQuestion): number[] {
  return question.options.map((_, index) => ({
    index,
    key: createHash("sha256")
      .update(`${attempt.id}:${attempt.owner_hash}:${question.id}:${index}`).digest(),
  })).sort((a, b) => Buffer.compare(a.key, b.key)).map(({ index }) => index);
}

export function diagnosticQuestionCount(mode: PilotAttempt["state"]["mode"]): number {
  return mode === "sprint_12" ? 12 : ALL_QUESTIONS.length;
}

export function diagnosticProgress(attempt: PilotAttempt, now: Date): DiagnosticProgress {
  const question = getNextQuestion(attempt);
  return {
    id: attempt.id,
    revision: attempt.version,
    mode: attempt.state.mode,
    sampled: attempt.state.responses.length,
    carried: attempt.state.carried,
    total: diagnosticQuestionCount(attempt.state.mode),
    question: question ? {
      id: question.id,
      domain: question.domain,
      skill: question.subSkill,
      prompt: question.prompt,
      options: optionOrder(attempt, question).map((index) => question.options[index]),
    } : null,
    completed: Boolean(attempt.completed_at),
    elapsedSeconds: Math.max(0, Math.floor((now.getTime() - Date.parse(attempt.created_at)) / 1000)),
  };
}

export function scoreAttempt(attempt: PilotResultRecord): DiagnosticResult {
  return evaluateDiagnosticSession({
    slug: attempt.id,
    mode: attempt.state.mode,
    responses: attempt.state.responses,
    durationSeconds: attempt.state.finishedSeconds,
    createdAt: attempt.created_at,
  });
}

function findSignal(result: DiagnosticResult): DomainId | null {
  const ranked = Object.values(result.domainScores).sort((a, b) => b.theta - a.theta);
  const [first, second] = ranked;
  const uncertainty = Math.hypot(first.standardError, second.standardError);
  return first.answeredCount && second.answeredCount && first.theta - second.theta > uncertainty
    ? first.domain : null;
}

export function toSkillMap(result: DiagnosticResult, token = "", demoName?: string): PublicSkillMap {
  return {
    token,
    scores: Object.fromEntries(DOMAIN_ORDER.map((domain) => [
      domain, result.domainScores[domain].score,
    ])) as Record<DomainId, number>,
    sampled: result.totalQuestions,
    signal: findSignal(result),
    ...(demoName ? { demoName } : {}),
  };
}

export function makeShareSnapshot(attempt: PilotAttempt): PublicSkillMap {
  return toSkillMap(scoreAttempt(attempt), `share_${randomBytes(24).toString("base64url")}`);
}

export async function getPublicSkillMap(token: string): Promise<PublicSkillMap | null> {
  const example = getExampleResult(token);
  if (example) return toSkillMap(example, token, example.displayName.split(" ")[0]);
  return SHARE_TOKEN.test(token) ? readPublicSnapshot(token) : readLegacyPublicMap(token);
}

export function getExampleResult(token: string): DiagnosticResult | null {
  if (token !== "demo-maya" && token !== "demo-dev") return null;
  const demos = getDemoProfiles();
  return token === "demo-maya" ? demos.maya : demos.dev;
}

export function resultEvidence(result: DiagnosticResult, includeReview = true) {
  const responses = new Map(result.responses.map((response) => [response.questionId, response]));
  return DOMAIN_ORDER.map((domain) => ({
    domain,
    answered: result.domainScores[domain].answeredCount,
    correct: result.domainScores[domain].correctCount,
    estimatedGrade: result.domainScores[domain].answeredCount
      ? result.domainScores[domain].gradeEquivalent
      : null,
    skills: ALL_QUESTIONS.filter((question) => question.domain === domain).map((question) => {
      const response = responses.get(question.id);
      return {
        id: question.id,
        label: question.subSkill,
        tier: question.tier,
        status: response ? (response.isCorrect ? "correct" : "incorrect") : "untested",
        review: includeReview && response ? {
          prompt: response.prompt,
          selected: response.options[response.selectedIndex],
          answer: response.options[response.correctIndex],
          explanation: response.explanation,
        } : undefined,
      } as const;
    }),
  }));
}

export function resultPath(attempt: PilotAttempt): string {
  const path = `/r/${attempt.id}`;
  return attempt.state.challengeToken
    ? `${path}?vs=${encodeURIComponent(attempt.state.challengeToken)}`
    : path;
}

export function awaitingReveal(attempt: PilotAttempt): boolean {
  return attempt.state.revealStatus === "pending";
}

export function rewindDiagnosticAttempt(attempt: PilotAttempt, now: Date) {
  const state = attempt.state;
  if (state.responses.length <= state.carried || (attempt.completed_at && !awaitingReveal(attempt))) {
    return null;
  }

  return {
    completed_at: null,
    state: {
      ...state,
      responses: state.responses.slice(0, -1),
      openedAt: now.toISOString(),
      finishedSeconds: undefined,
      revealStatus: awaitingReveal(attempt) ? undefined : state.revealStatus,
    },
  };
}

export function resultDestination(attempt: PilotAttempt): string {
  return awaitingReveal(attempt) ? `/r/${attempt.id}/reveal` : resultPath(attempt);
}
