import { describe, expect, it } from "vitest";
import { labForSkill, labs, type LabKey } from "./catalog";
import { adjust, emptySample, equation, initialValues, missions, model, spin, stats } from "./model";

const answers: Record<LabKey, [number[], number][]> = {
  fractions: [[[3, 6], 3], [[6, 9], 6], [[9, 12], 9]],
  area: [[[4, 3], 7], [[8, 2], 10], [[8, 3], 11]],
  slope: [[[1, 1], 1], [[2, -2], 2], [[-2, 1], -2]],
  equations: [[[4], 4], [[3], 3], [[7], 7]],
  probability: [[[4], 4], [[2], 2], [[3], 3]],
  data: [[[4, 5, 5, 7, 9], 30], [[1, 2, 6, 7, 9], 25], [[1, 2, 3, 6, 8], 20]],
};

describe("Math lab challenges", () => {
  it("maps only directly related skills, without ambiguous cross-links", () => {
    for (const lab of labs) for (const slug of lab.skills) expect(labForSkill(slug)).toBe(lab.key);
    expect(labForSkill("math-probability")).toBeUndefined(); // Conditional probability uses a different model.
    expect(labForSkill("constructor")).toBeUndefined();
  });
  for (const lab of labs) {
    const { key } = lab;
    for (const [i, mission] of missions[key].entries()) {
      it(`${key} challenge ${i + 1} has a unique prediction and a reachable solution`, () => {
        const before = model(mission, initialValues(key));
        const [solution, answer] = answers[key][i];
        expect(before.hint).toBeTruthy();
        expect(new Set(before.choices).size).toBe(3);
        expect(before.choices).toContain(answer);
        expect(before.answer).toBe(answer);
        const after = model(mission, solution, spin(emptySample, solution[0], 25, () => .99));
        expect(after.hint).toBeNull();
        expect(after.choices).toEqual(before.choices);
        expect(after.explanation).not.toMatch(/NaN|undefined|Infinity/);
        after.controls.forEach(([, min, max], n) => {
          expect(solution[n]).toBeGreaterThanOrEqual(min);
          expect(solution[n]).toBeLessThanOrEqual(max);
        });
      });
    }
  }
  it("checks every condition and accommodates alternate constructions", () => {
    expect(model(missions.fractions[0], [2, 4]).hint).toBeTruthy();
    expect(model(missions.area[1], [4, 4]).hint).toBeTruthy();
    expect(model(missions.area[1], [2, 8]).hint).toBeNull();
    expect(model(missions.slope[1], [2, 1]).hint).toContain("parallel");
    expect(model(missions.data[0], [6, 6, 6, 6, 6]).hint).toContain("two at or above");
    expect(model(missions.data[0], [1, 1, 1, 1, 1]).hint).toContain("Set one score to 5");
    expect(model(missions.data[0], [1, 4, 5, 10, 10]).hint).toBeNull();
  });
  it("clamps shaded pieces and sorts scores numerically without mutating input", () => {
    expect(adjust("fractions", [7, 10], 1, 4)).toEqual([4, 4]);
    const scores = [10, 2, 3, 1, 9];
    expect(stats(scores)).toMatchObject({ median: 3, mean: 5 });
    expect(scores).toEqual([10, 2, 3, 1, 9]);
    expect(equation(-1, -2)).toBe("y = −x − 2");
    expect(equation(0, 2)).toBe("y = 2");
  });
  it("samples equal sectors independently and never requires lucky outcomes", () => {
    let slot = 0;
    const first = spin(emptySample, 3, 8, () => slot++ / 8);
    expect(first).toMatchObject({ stars: 3, trials: 8, lastSlot: 7 });
    expect(model(missions.probability[2], [3], first).hint).toBeTruthy();
    const more = spin(first, 3, 17, () => 0);
    expect(more).toMatchObject({ stars: 20, trials: 25, lastSlot: 0 });
    expect(model(missions.probability[2], [3], more).hint).toBeNull();
    expect(model(missions.probability[2], [2], more).hint).toBeTruthy();
  });
});
