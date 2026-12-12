import { describe, expect, it } from "vitest";
import { gradeWindow, selectAdaptiveItem, subjectProbeWindow, type AdaptiveItem, type Evidence } from "./adaptive";
import { gradeToPriorTheta } from "./grades";

function probe(skillNodeId: string, grade: number, strandId = "linear", id = skillNodeId): AdaptiveItem {
  return {
    id, skillNodeId, strandId, grade, difficulty: gradeToPriorTheta(grade), quality: 1,
    tier: grade < 6 ? "elementary" : grade < 9 ? "middle_school" : grade < 13 ? "high_school" : "college",
  };
}

function answer(item: AdaptiveItem, correct: boolean | null): Evidence {
  return {
    subject: "math", item_id: item.id, skill_node_id: item.skillNodeId, itemGrade: item.grade, tier: item.tier,
    difficulty: item.difficulty, strandId: item.strandId, correct, choice: correct === null ? null : correct ? 0 : 1,
  };
}

const grade = 10;
const theta = gradeToPriorTheta(grade);
const missed = probe("inverse", 11);
const supported = [
  answer(missed, false),
  answer(probe("slope", 8), true),
  answer(probe("slope", 8, "linear", "slope-2"), true),
  answer(probe("lines", 9), true),
  answer(probe("intersections", 9.5), true),
  answer(probe("systems", 10), true),
];
const repeat = probe("systems", 10, "linear", "systems-2");
const foundation = probe("median", 6, "statistics");

describe("single-subject coverage probes", () => {
  it("keeps the local window for short, uncorroborated or skipped-only histories and after a new miss or reversal", () => {
    const miss = answer(probe("matrices", 11), false);
    const independent = [6, 7, 8, 9, 10].map(g => answer(probe("skill-" + g, g), true));
    const skipped = [foundation, repeat, missed, probe("other", 9)].map(item => answer(item, null));
    for (const history of [
      [], supported.slice(1, 3), independent, skipped, [...supported, miss], [...supported, miss, answer(repeat, true)],
    ]) {
      const window = subjectProbeWindow(theta, grade, history);
      expect(window).toEqual(gradeWindow(theta, grade, history));
      expect(selectAdaptiveItem([foundation, repeat], theta, grade, history, 30, window))
        .toBe(selectAdaptiveItem([foundation, repeat], theta, grade, history, 30));
    }
  });

  it("samples an untried strand instead of a repeat only when explicitly scoped", () => {
    const window = subjectProbeWindow(theta, grade, supported);
    const pool = [repeat, foundation];
    expect(selectAdaptiveItem(pool, theta, grade, supported, 30)).toBe(repeat);
    expect(selectAdaptiveItem(pool, theta, grade, supported, 30, window)).toBe(foundation);
    const local = probe("parallel-lines", 10);
    expect(selectAdaptiveItem([...pool, local], theta, grade, supported, 30, window)).toBe(foundation);
    const successor = { ...local, prerequisiteIds: ["systems"] };
    expect(selectAdaptiveItem([...pool, successor], theta, grade, supported, 30, window)).toBe(successor);
  });

  it("rejects low quality, stale, blocked or distant alternatives even if the local bank is exhausted", () => {
    const skipped = probe("angles", 7, "geometry");
    const history = [...supported, answer(skipped, null)];
    const window = subjectProbeWindow(theta, grade, history);
    for (const item of [
      { ...foundation, quality: 0.49 },
      probe("area", 5.5, "measurement"),
      probe("intercept", 7, "linear"),
      { ...foundation, prerequisiteIds: [missed.skillNodeId] },
      skipped,
      { ...skipped, id: "angles-2" },
    ]) {
      expect(selectAdaptiveItem([item, repeat], theta, grade, history, 30, window)).toBe(repeat);
      expect(selectAdaptiveItem([item], theta, grade, history, 30, window)).toBeUndefined();
    }
  });

  it("revalidates a materialized probe using the same window and excludes any previously assigned ID", () => {
    const window = subjectProbeWindow(theta, grade, supported);
    const select = (pool: AdaptiveItem[]) => selectAdaptiveItem(pool, theta, grade, supported, 30, window);
    const draft = { ...foundation, id: "case-v1:median:0" };
    expect(select([draft])).toBe(draft);
    const stored = { ...draft, id: "00000000-0000-4000-8000-000000000001" };
    expect(select([stored])).toBe(stored);
    expect(select([{ ...stored, id: supported[0].item_id }])).toBeUndefined();
  });

  it("returns to the demonstrated level after passing a lower foundation without pulling mixed sessions up", () => {
    const history = [...supported, answer(foundation, true)];
    const lower = { ...probe("range", 6.5, "statistics"), prerequisiteIds: [foundation.skillNodeId] };
    const pool = [lower, repeat];
    expect(selectAdaptiveItem(pool, theta, grade, history, 30)).toBe(lower);
    const window = subjectProbeWindow(theta, grade, history);
    expect(selectAdaptiveItem(pool, theta, grade, history, 30, window)).toBe(repeat);
    const blocked = { ...repeat, prerequisiteIds: [missed.skillNodeId] };
    expect(selectAdaptiveItem([blocked, lower], theta, grade, history, 30, window)).toBe(lower);
    const third = [...supported, answer(repeat, true), answer(foundation, true)];
    expect(selectAdaptiveItem([{ ...repeat, id: "systems-3" }, lower], theta, grade, third, 30,
      subjectProbeWindow(theta, grade, third))).toBe(lower);
  });
});
