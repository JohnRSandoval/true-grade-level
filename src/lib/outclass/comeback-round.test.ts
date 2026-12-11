import { describe, expect, it } from "vitest";
import { advanceRound, startRound } from "./comeback-round";
import { comebackTargets } from "./learning-plan";
import { comebackCard } from "./lessons/comeback";
import { starterPracticeSteps } from "./skill-practice-steps";
import type { DashboardNode } from "./dashboard";

function skill(slug: string, status: DashboardNode["status"] = "gap", ...parents: string[]): DashboardNode {
  return { id: slug, slug, title: slug, subject_id: "math", grade_equivalent: 7, tier: "middle_school", status,
    masteryProbability: 0.5, irt_difficulty: 0, prerequisite_ids: parents };
}

describe("comeback rounds", () => {
  it("targets the earliest gap with independent topics and ignores skips and recovered skills", () => {
    const graph = [
      skill("math-ratios"), skill("math-slope", "gap", "math-ratios"), skill("math-linear-graphs", "gap", "math-slope"),
      skill("math-angles"), skill("math-pythagorean-theorem"), skill("math-mean"),
      skill("math-decimals", "unmapped"), skill("math-fractions", "mastered"), skill("math-median", "in_progress"),
    ];
    expect(comebackTargets(graph).map(n => n.id)).toEqual(["math-ratios", "math-angles", "math-mean"]);
    expect(comebackTargets(graph.slice(-3))).toHaveLength(0);
    const last = graph.at(-1)!;
    last.missedPrompts = ["An earlier missed item"];
    expect(comebackTargets(graph.slice(-3))).toEqual([last]);
    expect(JSON.stringify(comebackCard(last, "practice", 0))).not.toContain(last.missedPrompts[0]);
  });

  it("places a second attempt after other skills, and always ends even after repeated misses", () => {
    let state = advanceRound(startRound(3), false);
    expect(state.queue.map(t => t.index)).toEqual([1, 2, 0]);
    for (const pass of [true, false, true, false]) state = advanceRound(state, pass);
    expect(state.queue).toHaveLength(0);
    expect(state.history.map(t => t.index)).toEqual([0, 1, 2, 0, 2]);
    expect(advanceRound(state, false)).toBe(state);
    expect(advanceRound(startRound(1), true).queue).toHaveLength(0);
  });

  it("supplies every skill with a playable second try and separate practice content", () => {
    for (const slug of Object.keys(starterPracticeSteps)) {
      for (let i = 0; i < 4; i++) {
        const [first, second] = comebackCard(skill(slug), "test" + i, i).exercises;
        expect(first.order).not.toEqual(second.order);
        for (const { order, example } of [first, second]) {
          expect(order).not.toEqual([0, 1, 2]);
          expect([...order].sort()).toEqual([0, 1, 2]);
          if (example?.options) expect(example.options).toContain(example.answer);
          else if (example) expect(example.unit).toBeDefined();
        }
        if (second.example) expect(second.example.prompt).not.toBe(first.example?.prompt);
      }
    }
  });
});
