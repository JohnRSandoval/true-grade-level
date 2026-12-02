import type { SubmittedResponseInput } from "./irt";
import type { DiagnosticMode, DomainId } from "./domains";

export const LEGACY_RESULT_SLUG = /^[a-z0-9][a-z0-9-]{0,13}-[a-f0-9]{6}$/;

export interface PublicSkillMap {
  token: string;
  scores: Record<DomainId, number>;
  sampled: number;
  signal: DomainId | null;
  demoName?: string;
}

export interface DiagnosticQuestion {
  id: string;
  domain: DomainId;
  skill: string;
  prompt: string;
  options: string[];
}

export interface DiagnosticProgress {
  id: string;
  revision: number;
  mode: DiagnosticMode;
  sampled: number;
  carried: number;
  total: number;
  question: DiagnosticQuestion | null;
  completed: boolean;
  elapsedSeconds: number;
}

export type LessonStep = "starting" | "practice" | "followUp";

export interface LessonAnswer {
  value: number;
  correct: boolean;
  at: string;
}

export interface LessonProgress {
  starting?: LessonAnswer;
  practice?: LessonAnswer;
  followUp?: LessonAnswer;
  dueAt?: string;
}

export interface PilotAttemptState {
  mode: DiagnosticMode;
  responses: SubmittedResponseInput[];
  carried: number;
  openedAt: string;
  challengeToken: string | null;
  finishedSeconds?: number;
  revealStatus?: "pending" | "skipped" | "subscribed";
  lesson?: LessonProgress;
  mapViewedAt?: string;
  lessonOpenedAt?: string;
  returnedAt?: string;
  recognized?: boolean;
  shareCreatedAt?: string;
  linkCopiedAt?: string;
  cardRequestedAt?: string;
  answerReport?: { email: string; unlockedAt: string; source: "reveal" | "result" };
}

export interface PilotAttempt {
  id: string;
  owner_hash: string;
  created_at: string;
  completed_at: string | null;
  version: number;
  state: PilotAttemptState;
  share_token: string | null;
  public_snapshot: PublicSkillMap | null;
}

export type PilotResultRecord = Pick<PilotAttempt, "id" | "created_at" | "completed_at" | "state">;
