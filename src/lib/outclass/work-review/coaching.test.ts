import { expect, it } from "vitest";
import { lessonCoaching, replayParts } from "./coaching";
import type { PhotoLesson } from "./lesson-contract";

const lesson: PhotoLesson = {
  title: "Transformations", reading: "PRIVATE_READING", topics: ["PRIVATE_TOPIC"], skill_slug: null,
  parts: ["Translation", "Reflection", "Rotation"].map((title, correctIndex) => ({
    title, correctIndex, prompt: "Try " + title, explanation: "Explain", example: "Demo " + title,
    options: ["A_SECRET", "B_SECRET", "C_SECRET", "D_SECRET"], feedback: "SECRET_FEEDBACK",
  })),
};

it("shares only the current generated question and example for hints", () => {
  const start = lessonCoaching(lesson, 0, []);
  expect(start.stage).toBe("practice");
  expect(start.material).toContain("Demo Translation");
  expect(JSON.stringify(start)).not.toMatch(/PRIVATE|SECRET|Reflection|Rotation/);
  expect(lessonCoaching(lesson, 0, [{ first: 2, final: null }]).stage).toBe("practice");
  expect(lessonCoaching(lesson, 0, [{ first: 2, final: 0 }]).stage).toBe("example");
});

it("gives a missed topic priority over a retry and keeps answer keys out of the recap", () => {
  const result = lessonCoaching(lesson, 3, [{ first: 0, final: 0 }, { first: 2, final: 1 }, { first: 1, final: 3 }]);
  expect(result).toMatchObject({ stage: "result", correctCount: 1, totalCount: 3 });
  expect(result.suggestions[0]).toContain("Rotation");
  expect(result.material).toContain("Got on retry — Reflection");
  expect(JSON.stringify(result)).not.toMatch(/PRIVATE|SECRET|Try Rotation|Demo/);
});

it("shuffles options without changing the correct response or mutating the lesson", () => {
  for (const n of [0, 0.42, 0.999]) {
    const parts = replayParts(lesson.parts, () => n);
    parts.forEach((part, i) => {
      const original = lesson.parts[i];
      expect(part.options).not.toEqual(original.options);
      expect(part.options[part.correctIndex]).toBe(original.options[original.correctIndex]);
    });
    const perfect = parts.map(p => ({ first: p.correctIndex, final: p.correctIndex }));
    expect(lessonCoaching({ ...lesson, parts }, parts.length, perfect).suggestions[0]).toContain("harder game");
  }
});
