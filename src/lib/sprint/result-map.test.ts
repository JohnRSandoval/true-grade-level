import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { SprintResultDashboard } from "@/components/SprintResultDashboard";
import type { SprintPublicMap, SprintResult } from "./contract";
import { legacyResultMap, resultMapOverlay, sprintResultMap } from "./result-map";

const legacy = legacyResultMap({
  token: "demo-maya", sampled: 12, signal: "verbal_and_rhetoric",
  scores: { quantitative_math: 70, systems_and_cs: 62, verbal_and_rhetoric: 82, scientific_reasoning: 75 },
});

const expanded: SprintPublicMap = {
  schema_version: 2, token: "sprint_" + "a".repeat(32), sampled: 13, signal: "engineering",
  subjects: {
    arts: { title: "Arts", score: null, grade: null },
    engineering: { title: "Engineering", score: 91, grade: 18 },
    math: { title: "Math", score: 55, grade: 10.5 },
    reading: { title: "Reading", score: 18, grade: 0 },
    science: { title: "Science", score: 56, grade: 11 },
    writing: { title: "Writing", score: 33, grade: 6 },
    history: { title: "History", score: 31, grade: 5.5 },
  },
};

describe("quick check result axes", () => {
  it("retains the legacy shape and formats grade labels across the expanded range", () => {
    expect(legacy.axes.map(axis => axis.title)).toEqual(["Math", "Systems", "Verbal", "Science"]);
    const current = sprintResultMap(expanded);
    expect(current.axes.map(axis => axis.id)).toEqual(["reading", "writing", "math", "science", "engineering", "arts", "history"]);
    expect(current.axes.map(axis => axis.gradeLabel)).toEqual([
      "Kindergarten", "Grade 6", "Grade 10", "Grade 11", "College Yr 6", null, "Grade 5",
    ]);
  });

  it("aligns mixed overlays in either orientation using shared subjects", () => {
    const current = sprintResultMap(expanded);
    const olderFirst = resultMapOverlay(legacy, current);
    expect(olderFirst.mixed).toBe(true);
    expect(olderFirst.axes.map(axis => [axis.title, axis.primary.score, axis.secondary?.score])).toEqual([
      ["Math", 70, 55], ["Engineering", 62, 91], ["Reading", 82, 18], ["Science", 75, 56],
    ]);
    expect(resultMapOverlay(current, legacy).axes.map(axis => axis.id)).toEqual(["reading", "math", "science", "engineering"]);
    expect(resultMapOverlay(current, null).axes).toHaveLength(7);
  });

  it("formats ranges without decimals or invented evidence on earlier maps", () => {
    const current = sprintResultMap({
      ...expanded, subjects: {
        reading: { ...expanded.subjects.reading, range: [0, 2], confidence: "developing" },
        science: { ...expanded.subjects.science, range: [10, 14], confidence: "preliminary" },
        engineering: { ...expanded.subjects.engineering, range: [15, 18], confidence: "supported" },
        writing: { ...expanded.subjects.writing, range: [6, 6.8], confidence: "supported" },
        math: { ...expanded.subjects.math, range: [9.5, 11], confidence: "developing" },
      },
    });
    expect(current.axes.map(axis => axis.gradeLabel)).toEqual([
      "K–Grade 2", "About Grade 6", "Grades 9–11", "Grade 10 to College Yr 2", "College years 3–6",
    ]);
    expect(current.signal).toBe("engineering");
    expect(sprintResultMap(expanded).axes.every(axis => !axis.confidence)).toBe(true);
    expect(legacy.signal).toBe("reading");
  });
});

const check: SprintPublicMap = {
  ...expanded, sampled: 2, signal: "math",
  subjects: {
    math: { title: "Math", grade: 7, score: 39, range: [5, 9], confidence: "developing" },
    arts: { title: "Arts", grade: null, score: null, confidence: "preliminary" },
  },
};

describe("quick check results", () => {
  beforeAll(() => vi.stubGlobal("React", React));
  afterAll(() => vi.unstubAllGlobals());

  it("avoids ranking partial, unsupported and overlapping estimates", () => {
    const math = { ...check.subjects.math, confidence: "supported" as const };
    const reading = { ...math, title: "Reading", grade: 4, range: [3, 5] as [number, number] };
    expect(sprintResultMap(check).signal).toBeNull();
    expect(sprintResultMap({ ...check, subjects: { math } }).signal).toBeNull();
    expect(sprintResultMap({ ...check, subjects: { math, reading } }).signal).toBeNull();
    expect(sprintResultMap({ ...check, subjects: { math: check.subjects.math, reading: { ...reading, range: [3, 4] } } }).signal).toBeNull();
  });

  it("labels each public comparison and omits owner actions", () => {
    const map = sprintResultMap(check);
    const secondary = sprintResultMap({ ...check, subjects: {
      ...check.subjects, math: { ...check.subjects.math, range: [4, 10], confidence: "preliminary" },
    } });
    const html = renderToStaticMarkup(React.createElement(SprintResultDashboard, { map, secondary }));
    for (const label of ["Grades 5–9", "Growing evidence", "Grades 4–10", "Limited evidence",
      "Insufficient evidence", "Shared map", "Friend’s map", "diagnostic?challenge=" + check.token]) expect(html).toContain(label);
    expect(html).not.toMatch(/subject=|import=|Strongest|Skills by subject|For practice/);
  });

  it("offers fresh checks on owned maps and excludes skips from attempts and misses", () => {
    const answer = {
      subject: "math", skillTitle: "Ratios", item_id: "item", skill_node_id: "node", difficulty: 1,
      prompt: "Private prompt", options: ["1", "2", "3", "4"], correctIndex: 0, mentalMathOnly: false,
      explanation: "Private explanation", tier: "middle_school", responseMs: 12, itemGrade: 7,
    } as const;
    const result: SprintResult = {
      schema_version: 2, grade: 6, subjects: check.subjects, signal: "math", sampled: 2,
      correctCount: 1, missedCount: 1, durationSeconds: 50,
      responses: [
        { ...answer, options: [...answer.options], correct: true, choice: 0 },
        { ...answer, options: [...answer.options], item_id: "other", correct: null, choice: null },
      ],
    };
    const html = renderToStaticMarkup(React.createElement(SprintResultDashboard, {
      map: sprintResultMap(result), secondary: null, owned: { result, id: "mine", shareToken: null, bridge: null },
    }));
    for (const label of ["1 of 1 correct", "1 skipped", "<dt>Missed</dt><dd>0</dd>", "Check Math again",
      "/diagnostic?subject=math", "/diagnostic?subject=arts", "up to 10 questions", "separate map",
      "For practice, start around Grade 7.", "at least two answers",
      "/outclass/onboarding?import=mine&amp;ref=3min-check"]) expect(html).toContain(label);
    expect(html).not.toMatch(/Private prompt|Private explanation|1 of 2 correct|Strongest/);
  });
});
