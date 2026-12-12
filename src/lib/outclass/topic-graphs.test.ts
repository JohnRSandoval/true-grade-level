import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphPrediction } from "./graph-predictions";
import { graphGoalSteps, graphValue, usableActivity } from "./otto-activity";
import { topicGraph } from "./topic-graphs";

// Model the scenario in the prompt independently of the plotted coefficients.
const scenarios: Record<string, [goal: number, solutions: number[], model: (x: number) => number]> = {
  "math-quadratics": [0, [-1, 3], x => (x - 1) ** 2 - 4],
  "math-factoring": [0, [1, 4], x => (x - 1) * (x - 4)],
  "math-logarithms": [3, [8], x => Math.log2(x)],
  "math-exponential-growth": [24, [3], x => 3 * 2 ** x],
  "math-powers": [32, [5], x => 2 ** x],
  "math-linear-graphs": [19, [7], x => 5 + 2 * x],
  "math-slope": [0, [4], x => 8 - 2 * x],
  "math-equations": [13, [5], x => 4 * x - 7],
  "math-inequalities": [22, [6], x => 4 + 3 * x],
  "math-linear-systems": [0, [3], x => (5 * x + 2) - (2 * x + 11)],
  "math-ratios": [32, [8], x => 4 * x],
  "math-percents": [3, [12], x => x / 4],
  "math-rectangle-area": [28, [7], x => x * 4],
  "math-perimeter": [14, [4], x => 2 * (x + 3)],
  "math-angles": [52, [38], x => 90 - x],
  "math-triangle-area": [18, [6], x => 6 * x / 2],
  "math-volume": [50, [5], x => x ** 2 * 2],
  "math-pythagorean-theorem": [25, [4], x => 3 ** 2 + x ** 2],
  "math-similarity": [12, [8], x => x * 3 / 2],
  "math-derivatives": [1, [3], x => (x - 3) ** 2 + 1],
  "math-integrals": [0, [2], x => 2 * (x - 2)],
  "science-density": [24, [8], x => x * 3],
  "science-forces": [3, [6], x => x / 2],
  "engineering-loops": [17, [5], x => 2 + 3 * x],
  "engineering-binary": [31, [5], x => 2 ** x - 1],
  "engineering-complexity": [28, [8], x => x * (x - 1) / 2],
  "engineering-optimization": [36, [6], x => x * (12 - x)],
};

describe("Otto topic graphs", () => {
  it("maps only the intended catalog skills to graphs", () => {
    const seed = readFileSync("supabase/seed_outclass.sql", "utf8");
    const skills = new Set(Array.from(seed.matchAll(/^\s*\('[a-z]+',\s*'([a-z0-9-]+)',/gm), match => match[1]));
    expect([...skills].filter(slug => topicGraph(slug)).sort()).toEqual(Object.keys(scenarios).sort());
    for (const unrelated of ["math-graph-theory", "math-linear-algebra", "math-quadratics-more", "constructor", "__proto__", ""]) {
      expect(topicGraph(unrelated)).toBeUndefined();
      expect(graphPrediction(unrelated)).toBeUndefined();
    }
  });

  for (const [slug, [goal, solutions, expectedY]] of Object.entries(scenarios)) {
    it(`${slug} offers an accurate, reachable challenge on the chat slider`, () => {
      const graph = topicGraph(slug)!;
      expect(usableActivity(graph)).toEqual(graph);
      expect(graph.goalY).toBe(goal);
      expect(graph.step).toBe(1);
      expect(Number.isInteger(graph.xMin) && Number.isInteger(graph.xMax)).toBe(true);
      expect(graph.xMax - graph.xMin).toBeLessThanOrEqual(20);
      const hits: number[] = [];
      for (let x = graph.xMin; x <= graph.xMax; x += graph.step) {
        const y = graphValue(graph, x);
        expect(y).toBeCloseTo(expectedY(x), 9);
        if (Math.abs(y - goal) < 1e-5) hits.push(x);
      }
      expect(hits).toEqual(solutions);
      expect(graphGoalSteps(graph).map(i => graph.xMin + i * graph.step)).toEqual(solutions);
      expect(graphPrediction(slug)).toMatchObject({
        prompt: expect.any(String), answer: expect.any(Number), unit: expect.any(String),
        hint: expect.any(String), explanation: expect.any(String),
      });
    });
  }
});

it("shares the same slider grid for decimal steps, end points and unreachable goals", () => {
  const graph = { ...topicGraph("math-linear-graphs")!, a: 1, b: 0, xMin: 0, xMax: 0.3, step: 0.1, goalY: 0.3 };
  expect(graphGoalSteps(graph)).toEqual([3]);
  expect(usableActivity(graph)).toEqual(graph);
  const missed = { ...graph, goalY: 0.15 };
  expect(graphGoalSteps(missed)).toEqual([]);
  expect(usableActivity(missed)).toMatchObject({ goalY: null });
  expect(graphGoalSteps({ ...graph, goalY: null })).toEqual([]);
  expect(graphGoalSteps({ ...graph, step: 0 })).toEqual([]);
  expect(graphGoalSteps({ ...graph, step: 0.000001 })).toEqual([]);
});
