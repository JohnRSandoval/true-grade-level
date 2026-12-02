import { diagnosticGrades, type SubjectGrades } from "./dashboard";
import { subjectIds } from "./generation/schemas";
import type { OutclassDiagnosticSession } from "./types";

export function hasOutclassPassword(appMetadata: unknown) {
  if (!appMetadata || typeof appMetadata !== "object") return false;
  const metadata = appMetadata as { provider?: unknown; providers?: unknown };
  return Array.isArray(metadata.providers) ? metadata.providers.includes("email") : metadata.provider === "email";
}

type HistoryRow = Pick<OutclassDiagnosticSession, "id" | "completed_at" | "duration_minutes" | "subject_scores_json">;

export type DiagnosticHistoryRecord = {
  id: string;
  completedAt: string;
  durationMinutes: OutclassDiagnosticSession["duration_minutes"];
  accuracy: { correct: number; answered: number } | null;
  grades: SubjectGrades;
  peakGrade: number | null;
};

export type DiagnosticHistoryPage = {
  sessions: DiagnosticHistoryRecord[];
  next: { completedAt: string; id: string } | null;
};

export function summarizeDiagnostic(row: HistoryRow & { completed_at: string }): DiagnosticHistoryRecord {
  const grades = diagnosticGrades(row);
  const available = Object.values(grades).filter(grade => grade !== null);
  let answered = 0;
  let correct = 0;
  for (const subject of subjectIds) {
    const score = row.subject_scores_json[subject];
    if (!score || typeof score !== "object" || Array.isArray(score)) continue;
    const { answered_count, correct_count } = score;
    if (typeof answered_count === "number" && Number.isSafeInteger(answered_count) && answered_count >= 0
      && typeof correct_count === "number" && Number.isSafeInteger(correct_count) && correct_count >= 0
      && correct_count <= answered_count) {
      answered += answered_count;
      correct += correct_count;
    }
  }
  return {
    id: row.id,
    completedAt: row.completed_at,
    durationMinutes: row.duration_minutes,
    accuracy: answered > 0 ? { correct, answered } : null,
    grades,
    peakGrade: available.length ? Math.max(...available) : null,
  };
}

export const maxDisplayNameLength = 60;
export const minPasswordLength = 8;
export const maxPasswordLength = 128;

export function newPasswordError(password: string, confirmation: string) {
  if (password.length < minPasswordLength) return "Enter at least 8 characters.";
  if (password.length > maxPasswordLength) return "Choose a password with 128 characters or fewer.";
  if (password !== confirmation) return "New passwords don’t match.";
  return null;
}
