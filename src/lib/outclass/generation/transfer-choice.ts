import { hasCorrectLinearSystemOption } from "./linear-system-answer";
import type { Lesson, Question } from "./schemas";

type Challenge = Lesson["transfer"][number];
type Choice = Pick<Question, "prompt" | "options" | "correctIndex" | "mentalMathOnly"> & { explanation?: string };

function comparable(text: string) {
  return text.normalize("NFKC").trim().toLowerCase();
}

export function readTransferChoice({ prompt, expectedResponse }: Pick<Challenge, "prompt" | "expectedResponse">) {
  const lines = prompt.trim().split(/\r?\n/);
  const options = lines.splice(-4).map((line, index) => {
    const match = line.trim().match(/^([1-4])\.\s+(.+)$/);
    return match?.[1] === String(index + 1) ? match[2] : "";
  });
  const stem = lines.join("\n").trim();
  const keys = options.map(comparable);
  if (!stem || keys.length !== 4 || keys.includes("") || new Set(keys).size !== 4) return null;

  const expected = comparable(expectedResponse);
  const firstLine = expected.split(/\r?\n/, 1)[0].trim();
  let correctIndex = keys.indexOf(firstLine);
  if (correctIndex < 0) {
    // Previously seeded questions put the answer and explanation on the same line.
    const matches = keys.flatMap((option, index) =>
      [". ", ": ", "; "].some(separator => firstLine.startsWith(option + separator)) ? [index] : []);
    if (matches.length !== 1) return null;
    correctIndex = matches[0];
  }
  const choice = { prompt: stem, options, correctIndex, explanation: expectedResponse };
  return hasCorrectLinearSystemOption(choice) ? choice : null;
}

export function formatTransferChoice(question: Choice, hints: string[]): Challenge {
  const options = question.options.map((option, index) => `${index + 1}. ${option}`);
  const answer = question.options[question.correctIndex];
  return {
    prompt: [question.prompt, ...options].join("\n"),
    expectedResponse: question.explanation ? [answer, question.explanation].join("\n") : answer,
    hints,
    ...(question.mentalMathOnly === true && { mentalMathOnly: true }),
  };
}
