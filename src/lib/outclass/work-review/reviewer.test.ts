import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { jpegPrefix, maxPhotoBytes, type WorkReviewResult } from "./contract";
import { checkedLesson, checkedLessonSet, checkedReview, cleanPhoto } from "./reviewer";

vi.mock("server-only", () => ({}));

const makeImage = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "white" } });
const dataUrl = (bytes: Buffer) => jpegPrefix + bytes.toString("base64");

describe("cleanPhoto", () => {
  it("corrects orientation, strips EXIF and removes anything after the JPEG", async () => {
    const input = await makeImage(96, 48).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const marker = Buffer.from("do not forward this trailer");
    const cleaned = await cleanPhoto(dataUrl(Buffer.concat([input, marker])));
    expect(cleaned).toMatch(/^data:image\/jpeg;base64,/);
    const output = Buffer.from(cleaned!.slice(jpegPrefix.length), "base64");
    const info = await sharp(output).metadata();
    expect(info).toMatchObject({ format: "jpeg", width: 48, height: 96 });
    expect(info.exif).toBeUndefined();
    expect(info.orientation).toBeUndefined();
    expect(output.includes(marker)).toBe(false);
  });

  it("limits the decoded dimensions as well as the size of the byte stream", async () => {
    const valid = await makeImage(1600, 48).jpeg().toBuffer();
    expect(await cleanPhoto(dataUrl(valid))).toBeTruthy();
    for (const [width, height] of [[1601, 90], [48, 1601], [47, 90], [90, 47], [1700, 1700]]) {
      expect(await cleanPhoto(dataUrl(await makeImage(width, height).jpeg().toBuffer()))).toBeNull();
    }
    // A one-byte overflow can still be the same base64 length as an allowed file.
    const oversized = Buffer.alloc(maxPhotoBytes + 1);
    valid.copy(oversized);
    expect(await cleanPhoto(dataUrl(oversized))).toBeNull();
  });

  it("rejects external URLs, MIME spoofing, malformed data and broken JPEGs", async () => {
    const png = await makeImage(100, 100).png().toBuffer();
    for (const input of ["https://example.test/remote.jpeg", dataUrl(png), "data:image/png;base64,AAAA",
      jpegPrefix, jpegPrefix + "!!!!", dataUrl(Buffer.from([255, 216, 255, 0]))]) {
      expect(await cleanPhoto(input)).toBeNull();
    }
  });
});

const step = { work: "3x = 12", verdict: "correct", feedback: "You subtracted equally." } as const;
const error = { work: "x = 12 - 3", verdict: "first_error", feedback: "Look at the coefficient." } as const;
const later = { work: "x = 9", verdict: "not_checked", feedback: "Revisit the earlier step first." } as const;
const review: WorkReviewResult = {
  status: "first_error", steps: [step, error, later], strength: "You kept both sides balanced.",
  next_step: "Undo the multiplication.", question: "Which operation reverses multiplication?",
};

describe("checkedReview", () => {
  it("accepts a single located error or an explicit request for clarification", () => {
    expect(checkedReview(review)).toEqual(review);
    expect(checkedReview({ ...review, status: "needs_clarity", steps: [], strength: "" })).toBeTruthy();
    expect(checkedReview({ ...review, status: "on_track", steps: [step] })).toBeTruthy();
    expect(checkedReview({ ...review, status: "complete", steps: [step] })).toBeTruthy();
  });

  it("rejects an inconsistent verdict, a second error or a judgment after the error", () => {
    for (const steps of [[], [step], [error, error], [error, step], [later, error]]) {
      expect(checkedReview({ ...review, steps })).toBeNull();
    }
    for (const status of ["on_track", "complete", "needs_clarity"]) {
      expect(checkedReview({ ...review, status })).toBeNull();
    }
  });

  it("does not return contact details, links or empty prompts", () => {
    expect(checkedReview({ ...review, steps: [{ ...step, work: " " }, error] })).toBeNull();
    expect(checkedReview({ ...review, steps: [{ ...step, feedback: " " }, error] })).toBeNull();
    expect(checkedReview({ ...review, steps: [error, { ...later, work: "pupil@example.test" }] })).toBeNull();
    expect(checkedReview({ ...review, strength: "https://example.test" })).toBeNull();
    expect(checkedReview({ ...review, next_step: " " })).toBeNull();
    expect(checkedReview({ ...review, question: " " })).toBeNull();
  });
});

const part = {
  title: "Find a unit rate", explanation: "Divide cost by count.", example: "Four for $8 means $2 each.",
  prompt: "If five notebooks cost $15, how much is one?", options: ["$2", "$3", "$4", "$5"],
  correctIndex: 1, feedback: "Divide 15 by 5.",
};
const lesson = {
  title: "Unit rates", reading: "A price comparison", skill_slug: "math-ratios", topics: ["Prices"],
  parts: [part, { ...part, title: "Use the rate", prompt: "How much for two at $2 each?", correctIndex: 2, feedback: "Double $2." }],
};

describe("checkedLesson", () => {
  it("retains the right answer through each independent shuffle and removes unknown skill links", () => {
    const parsed = checkedLesson({ lesson }, ["math-ratios"]);
    expect(parsed?.skill_slug).toBe("math-ratios");
    expect(parsed?.parts.map(p => p.options[p.correctIndex])).toEqual(["$3", "$4"]);
    expect(checkedLesson({ lesson }, ["math-slope"])?.skill_slug).toBeNull();
  });

  it("rejects unverifiable lessons, duplicates, blank choices and out-of-range answer keys", () => {
    expect(checkedLesson({ lesson: null }, [])).toBeNull();
    expect(checkedLesson({ lesson: { ...lesson, reading: " " } }, [])).toBeNull();
    expect(checkedLesson({ lesson: { ...lesson, title: " " } }, [])).toBeNull();
    expect(checkedLesson({ lesson: { ...lesson, parts: [part] } }, [])).toBeNull();
    for (const invalid of [
      { explanation: " " }, { example: " " }, { prompt: " " }, { feedback: " " },
      { options: ["unit", " Unit ", "two", "three"] }, { options: [" ", "1", "2", "3"] },
      { options: ["1", "2", "3"] }, { correctIndex: 4 }, { feedback: "www.example.test" },
    ]) {
      expect(checkedLesson({ lesson: { ...lesson, parts: [part, { ...part, ...invalid }] } }, [])).toBeNull();
    }
  });
});

describe("checkedLessonSet", () => {
  const group = { lesson, subject: "Math", pages: [1] };
  const parse = (lessons: unknown[], unreadablePages: number[] = []) =>
    checkedLessonSet({ lessons, unreadablePages }, ["math-ratios"], 2);

  it("rejects missing, reused or out-of-range page numbers and duplicate subject lessons", () => {
    for (const pages of [[1], [1, 1], [0, 1], [1, 3], [1.5, 2], [], [2, 1, 2]]) {
      expect(parse([{ ...group, pages }])).toBeNull();
    }
    expect(parse([group], [1])).toBeNull();
    expect(parse([], [1, 2])?.lessons).toEqual([]);
    for (const subject of ["math", "  MATH  ", "Mathematics", "Algebra"]) {
      expect(parse([group, { ...group, subject, pages: [2] }])).toBeNull();
    }
  });

  it("applies output and link checks to every group, even if earlier lessons are valid", () => {
    const second = { ...group, subject: "Science", pages: [2] };
    expect(parse([group, second])?.lessons[1].lesson.skill_slug).toBeNull();
    for (const invalid of [{ subject: "https://example.test" }, { subject: "private@example.test" },
      { lesson: { ...lesson, reading: "www.example.test" } }, { lesson: { ...lesson, parts: [part] } },
      { matchedSkill: { id: "untrusted" } }]) {
      expect(parse([group, { ...second, ...invalid }])).toBeNull();
    }
  });
});
