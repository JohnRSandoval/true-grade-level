import { describe, expect, it } from "vitest";
import type { SprintPublicMap } from "./contract";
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

describe("3-minute check result axes", () => {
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
});
