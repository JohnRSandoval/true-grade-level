import { expect, it } from "vitest";
import { lessonCoaching, recallTargets, replayParts } from "./coaching";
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

const original = Object.freeze([
  Object.freeze({ first: 0, final: 0 }),
  Object.freeze({ first: 2, final: 1 }),
  Object.freeze({ first: 1, final: 3 }),
]);

it("queues duplicate titles by original index with recall misses first and guided successes last", () => {
  const parts = Array.from({ length: 4 }, () => ({ ...lesson.parts[0] }));
  const answers = [
    { first: 3, final: 1 }, { first: 2, final: 0 }, { first: 1, final: 2 }, { first: 0, final: 0 },
  ];
  expect(recallTargets(parts, answers)).toEqual([0, 2, 1]);
  expect(recallTargets(parts, answers, { 0: "guided", 3: "missed" })).toEqual([3, 2, 1, 0]);
  expect(recallTargets(parts, answers, { 0: "guided", 3: "independent" })).toEqual([2, 1, 0]);
});

it("preserves lesson order within each priority group even as recall outcomes change", () => {
  const parts = Array.from({ length: 4 }, () => ({ ...lesson.parts[0] }));
  const answers = [0, 3, 0, 2].map(final => ({ first: 1, final }));
  expect(recallTargets(parts, answers)).toEqual([1, 3, 0, 2]);
  expect(recallTargets(parts, answers, { 3: "missed", 2: "guided", 1: "missed", 0: "guided" })).toEqual([1, 3, 0, 2]);
  expect(recallTargets(parts, answers, { 3: "guided", 2: "missed", 1: "independent", 0: "missed" })).toEqual([0, 2, 3]);
});

it("never queues unfinished, absent, independently recalled or out-of-range parts", () => {
  expect(recallTargets(lesson.parts, [original[0], { first: 2, final: null }], {
    1: "missed", 2: "guided", 9: "missed",
  })).toEqual([]);
  expect(recallTargets(lesson.parts, original, { 1: "independent", 2: "independent" })).toEqual([]);
});

it("keeps recall out of an open part, including the hint after a first miss", () => {
  const recall = { 0: "independent", 1: "guided", 2: "missed" } as const;
  const pending = [original[0], { first: 2, final: null }];
  const hint = lessonCoaching(lesson, 1, pending, recall);
  expect(hint).toEqual(lessonCoaching(lesson, 1, pending));
  expect(hint.stage).toBe("practice");
  expect(JSON.stringify(hint)).not.toMatch(/SECRET|PRIVATE|Translation|Rotation|recall/);
  expect(lessonCoaching(lesson, 1, original, recall)).toEqual(lessonCoaching(lesson, 1, original));
});

it("prioritizes current misses, then unchecked misses, unchecked retries and guided successes", () => {
  const priorities = [
    [{ 0: "missed" }, "Translation"],
    [{ 0: "guided" }, "Rotation"],
    [{ 0: "guided", 2: "independent" }, "Reflection"],
    [{ 0: "guided", 1: "independent", 2: "independent" }, "Translation"],
  ] as const;
  for (const [recall, expected] of priorities) {
    const result = lessonCoaching(lesson, 3, original, Object.freeze(recall));
    expect(result).toMatchObject({ stage: "result", correctCount: 1, totalCount: 3 });
    expect(result.suggestions[0]).toContain(expected);
  }
});

it("records each latest outcome by title without sending raw work or changing the lesson score", () => {
  const withPrivateWork = { ...lesson, photos: ["PRIVATE_PHOTO"], notes: "PRIVATE_NOTES" };
  const result = lessonCoaching(withPrivateWork, 3, original, { 0: "missed", 1: "guided", 2: "independent" });
  expect(result).toMatchObject({ stage: "result", correctCount: 1, totalCount: 3 });
  expect(result.material).toContain("Got on first try — Translation");
  expect(result.material).toContain("Got on retry — Reflection");
  expect(result.material).toContain("Missed in the original lesson — Rotation");
  expect(result.material).toContain("Solved independently — Rotation");
  expect(result.material).toContain("Solved with help — Reflection");
  expect(result.material).toContain("Still practicing — Translation");
  expect(JSON.stringify(result)).not.toMatch(/PRIVATE|SECRET|Try |Explain|Demo|correctIndex|options|feedback/);
});

it("retires a resolved miss and offers a harder game after independent recall", () => {
  const before = lessonCoaching(lesson, 3, original, { 1: "independent", 2: "missed" });
  expect(before.suggestions[0]).toContain("Rotation");
  const result = lessonCoaching(lesson, 3, original, { 1: "independent", 2: "independent" });
  expect(result).toMatchObject({ stage: "result", correctCount: 1, totalCount: 3 });
  expect(result.material).toContain("Solved independently — Reflection, Rotation");
  expect(result.material).not.toContain("Still practicing");
  expect(result.suggestions[0]).toContain("harder game");
  expect(result.suggestions.join(" ")).not.toMatch(/Reflection|Rotation|tricky/);
});

it("ignores unknown recall indices and keeps maximum-length recap titles within the chat limit", () => {
  expect(lessonCoaching(lesson, 3, original, { 9: "missed" })).toEqual(lessonCoaching(lesson, 3, original));
  const long = { ...lesson, title: "T".repeat(120), parts: [...lesson.parts, lesson.parts[0]].map((part, index) =>
    ({ ...part, title: String(index).repeat(110) })) };
  const recap = lessonCoaching(long, 4, [...original, original[0]], { 0: "guided", 1: "independent", 2: "missed", 3: "guided" });
  expect(recap.material.length).toBeLessThanOrEqual(1600);
  for (const { title } of long.parts) expect(recap.material.split(title)).toHaveLength(3);
  for (const suggestion of recap.suggestions) expect(suggestion.length).toBeLessThanOrEqual(2000);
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
