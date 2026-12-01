import type { DiagnosticResult } from "./irt";

export function parseReportEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export function makeAnswerReview(result: DiagnosticResult) {
  const missed = result.responses.filter((response) => !response.isCorrect);
  return {
    missed: missed.map((response) => ({
      id: response.questionId,
      skill: response.subSkill,
      prompt: response.prompt,
      selected: response.options[response.selectedIndex],
      correct: response.options[response.correctIndex],
      explanation: response.explanation,
    })),
    priorities: missed
      .filter((response, index) => missed.findIndex((item) => item.domain === response.domain) === index)
      .slice(0, 3)
      .map((response) => ({
        skill: response.subSkill, practice: response.transferHook.replace(/\.$/, ""),
      })),
  };
}

export type AnswerReview = ReturnType<typeof makeAnswerReview>;
