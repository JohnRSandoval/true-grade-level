import { describe, expect, it } from "vitest";
import {
  gradeWindow, initialDiagnosticTheta, selectAdaptiveItem, subjectEstimates, type AdaptiveItem, type Evidence,
} from "./adaptive";
import { placementOrder } from "./adaptive-order";
import { diagnosticBank, diagnosticExhibit, type Skill } from "./diagnostic-bank";
import { diagnosticScoresSchema } from "./diagnostic-contract";
import { diagnosticOutcomes } from "./diagnostic-mastery";

function probe(skillNodeId: string, grade: number, prerequisiteIds: string[] = [], strandId = "linear", id = skillNodeId): AdaptiveItem {
  return {
    skillNodeId, id, grade, difficulty: (grade - 9) / 3.6, strandId, prerequisiteIds,
    tier: grade < 6 ? "elementary" : grade < 9 ? "middle_school" : grade < 13 ? "high_school" : "college",
  };
}
function answer(item: AdaptiveItem, correct: boolean | null): Evidence {
  return {
    subject: "math", item_id: item.id, skill_node_id: item.skillNodeId, itemGrade: item.grade, tier: item.tier,
    difficulty: item.difficulty, correct, choice: correct === null ? null : Number(correct),
    strandId: item.strandId, prerequisiteIds: item.prerequisiteIds,
  };
}

const ratio = probe("ratio", 7, ["fractions"], "ratios");
const slope = probe("slope", 8, ["ratio"]);
const line = probe("line", 9, ["ratio", "slope"]);
const fractions = probe("fractions", 6, [], "fractions");
const geometry = probe("geometry", 8, [], "geometry");
const priors = initialDiagnosticTheta(8, {});

describe("placement along the skill graph", () => {
  it("tests a real prerequisite or successor ahead of a closer unrelated skill", () => {
    const unrelated = probe("averages", 9, [], "statistics");
    expect(selectAdaptiveItem([unrelated, line], 0, 8, [answer(slope, true)], 15)).toBe(line);
    expect(selectAdaptiveItem([probe("area", 7), ratio], 0, 8, [answer(slope, false)], 15)).toBe(ratio);
    expect(selectAdaptiveItem([geometry, fractions], 0, 8, [answer(slope, false), answer(ratio, false)], 15)).toBe(fractions);
  });

  it("isolates a missing second dependency and checks the lower side with a fresh example", () => {
    const missed = [answer(line, false), answer(slope, true)];
    expect(selectAdaptiveItem([ratio, geometry], 0, 8, missed, 30)).toBe(ratio);
    const alternate = { ...slope, id: "slope-alternate" };
    expect(selectAdaptiveItem([line, slope, alternate, geometry], 0, 8, missed, 10)).toBe(alternate);
    expect(gradeWindow(0, 8, missed).aim).toBe(8.5);
    const history = [...missed, answer(alternate, true)];
    const outcomes = diagnosticOutcomes(subjectEstimates(priors, history), history, []);
    expect(outcomes).toMatchObject([{ skill_node_id: "line", status: "gap" }, { skill_node_id: "slope", status: "mastered" }]);
  });

  it("uses the third check to sample a new strand once the anchor is supported", () => {
    const seen = [answer(ratio, true), answer(slope, true)];
    expect(selectAdaptiveItem([line, geometry], 0, 8, seen, 10)).toBe(geometry);
    const outcomes = diagnosticOutcomes(subjectEstimates(priors, seen), seen, []);
    expect(outcomes.map(item => item.status)).toEqual(["mastered", "in_progress"]);
    expect(outcomes.some(item => item.skill_node_id === "fractions")).toBe(false);
  });

  it("resists isolated guesses, contradictory responses and skips", () => {
    const half = [answer(slope, true), answer(line, null)];
    const both = [...half, answer({ ...slope, id: "second" }, false), answer({ ...line, id: "third" }, true)];
    for (const history of [half, both]) {
      const outcomes = diagnosticOutcomes(subjectEstimates(priors, history), history, []);
      expect(outcomes.every(item => item.status === "in_progress")).toBe(true);
    }
    expect(diagnosticOutcomes(subjectEstimates(priors, half), half, [])).toHaveLength(1);
    const isolated = [answer(slope, false)];
    expect(diagnosticOutcomes(subjectEstimates(priors, isolated), isolated, [])[0].status).toBe("in_progress");
    const missed = [...isolated, answer({ ...slope, id: "second" }, false)];
    expect(diagnosticOutcomes(subjectEstimates(priors, missed), missed, [])[0].status).toBe("gap");
  });

  it("keeps placement order-independent, inside measured levels and transparent about coverage", () => {
    const history = [answer(ratio, true), answer(line, false), answer(slope, true), answer(geometry, null)];
    const scores = subjectEstimates(priors, history);
    expect(scores.math.grade_range).toEqual(subjectEstimates(priors, [...history].reverse()).math.grade_range);
    expect(scores.math.grade_equivalent).toBeLessThanOrEqual(8.5);
    expect(scores.math).toMatchObject({ sampled_skills: 3, sampled_strands: 2, confidence: "developing" });
    expect(scores.reading).toMatchObject({ grade_equivalent: null, sampled_skills: 0, sampled_strands: 0 });
    const first = subjectEstimates(priors, history.slice(0, 1)).math;
    expect(first.confidence).toBe("preliminary");
    expect(first.grade_equivalent).toBeLessThanOrEqual(7.5);
    expect(scores.math.standard_error).toBeLessThan(first.standard_error);
    expect(diagnosticScoresSchema.parse(scores)).toEqual(scores);
    const legacy = { theta: 0, standard_error: 1, grade_equivalent: 9, observed_count: 1, answered_count: 1, correct_count: 1 };
    expect(diagnosticScoresSchema.parse({ ...scores, math: legacy }).math).toEqual(legacy);
  });

  it("lets repeated success overturn a large underestimation without placing above the hardest check", () => {
    const history = [1, 2, 4, 5, 6, 8, 9, 10, 12].map(g => answer(probe("g" + g, g), true));
    const score = subjectEstimates(initialDiagnosticTheta(1, {}), history).math;
    expect(score.grade_equivalent).toBeGreaterThanOrEqual(10);
    expect(score.grade_equivalent).toBeLessThanOrEqual(12.5);
    expect(score.confidence).not.toBe("supported");
  });

  it("recovers from a distant starting grade for both advancing and struggling learners", () => {
    const bank = Array.from({ length: 19 }, (_, g) => [0, 1, 2].map(k =>
      probe(String(g), g, g ? [String(g - 1)] : [], "s" + Math.floor(g / 3), g + "-" + k))).flat();
    for (const level of [2, 7, 11, 15]) {
      const start = level < 8 ? level + 5 : level - 5;
      const initial = initialDiagnosticTheta(start, {});
      const history: Evidence[] = [];
      for (let i = 0; i < 9; i++) {
        const score = subjectEstimates(initial, history).math;
        const item = selectAdaptiveItem(bank, score.theta, start, history, 30)!;
        expect(item).toBeDefined();
        history.push(answer(item, item.grade <= level));
      }
      const result = subjectEstimates(initial, history).math;
      expect(new Set(history.map(e => e.item_id))).toHaveLength(history.length);
      expect(Math.abs(result.grade_equivalent! - level), JSON.stringify({ level, result, grades: history.map(e => e.itemGrade) })).toBeLessThanOrEqual(1);
    }
  });
});

describe("diagnostic assignment quality", () => {
  const skill: Skill = { id: "s", slug: "math-linear-graphs", grade_equivalent: 8, irt_difficulty: -1,
    tier: "middle_school", prerequisite_ids: ["ratio"], subject_id: "math" };
  const biased = { id: "bad", generation_key: "starter:math-linear-graphs", skill_node_id: "s", difficulty: -1,
    is_selectable: true, payload_json: { prompt: "Choose a graph.", correctIndex: 0, explanation: "A line.", estimatedSeconds: 35,
      transferHook: "Try another example.", options: ["A line through every point because the change is constant.", "A ring.", "An arc.", "A point."] } };
  it("rejects obvious cues before selecting and never recreates disabled cases", () => {
    const candidates = diagnosticBank([skill], [biased]);
    expect(candidates.some(q => q.id === "bad")).toBe(false);
    const visual = candidates.find(q => diagnosticExhibit(q.generationKey))!;
    expect(visual.prerequisiteIds).toEqual(["ratio"]);
    const retired = { ...biased, id: "retired", generation_key: visual.id, payload_json: visual.payload, is_selectable: false };
    expect(diagnosticBank([skill], [retired]).some(item => item.payload.prompt === visual.payload.prompt)).toBe(false);
    const revised = diagnosticBank([skill], [{ ...biased, generation_key: visual.id }]).find(item => item.payload.prompt === visual.payload.prompt)!;
    expect(revised.id).toMatch(/^case-v2:/);
    expect(diagnosticExhibit(revised.id)).toEqual(diagnosticExhibit(visual.id));
    const stale = { ...retired, is_selectable: true, payload_json: { ...visual.payload, options: ["A", "B", "C", "D"] } };
    const refreshed = diagnosticBank([skill], [stale]).find(item => item.payload.prompt === visual.payload.prompt)!;
    expect(refreshed.id).toMatch(/^case-v2:/);
    expect(refreshed.payload.options).toEqual(visual.payload.options);
    expect(selectAdaptiveItem([{ ...ratio, quality: 0.2 }], 0, 8, [answer(slope, false)], 15)).toBeUndefined();
  });
  it("keeps Back stable without a guessable last answer in blocks of four", () => {
    const positions = Array.from({ length: 24 }, (_, i) => {
      const order = placementOrder("seed", i, "id" + i, 2, 4);
      expect(placementOrder("seed", i, "id" + i, 2, 4)).toEqual(order);
      expect([...order].sort()).toEqual([0, 1, 2, 3]);
      return order.indexOf(2);
    });
    expect(new Set(positions).size).toBe(4);
    expect(positions.some((p, i) => i > 0 && p === positions[i - 1])).toBe(true);
  });
});
