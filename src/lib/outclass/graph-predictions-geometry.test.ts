import { describe, expect, it } from "vitest";
import { geometryPredictions } from "./graph-predictions-geometry";
import { graphValue } from "./otto-activity";
import { topicGraph } from "./topic-graphs";

type Skill = keyof typeof geometryPredictions;
type Solve = (x: number, at: (x: number) => number) => number;

// Start with the actual goal on the slider, then solve the changed scenario.
const cases: Record<Skill, [unit: string, solve: Solve]> = {
  "math-percents": ["cents", earnings => earnings / 2 * 25 / 100 * 100],
  "math-rectangle-area": ["tiles", rows => rows * 6],
  "math-perimeter": ["cm", width => 2 * ((width + 2) + (3 + 1))],
  "math-angles": ["°", x => 180 - x],
  "math-triangle-area": ["m²", height => 4 * (height + 2) / 2],
  "math-volume": ["cm³", side => (2 * side) ** 2 * 2],
  "math-pythagorean-theorem": ["", leg => Math.hypot(3 * 3, leg * 3)],
  "math-similarity": ["cm²", (width, at) => at(width) * at(4)],
  // For a quadratic the centered difference gives the exact tangent slope.
  "math-derivatives": ["m/s", (turn, at) => (at(turn) - at(turn - 2)) / 2],
  // Trapezoids integrate each linear segment exactly. Sum absolute areas for distance.
  "math-integrals": ["m", (turn, at) => Math.abs((at(0) + at(turn)) * turn / 2)
    + Math.abs((at(turn) + at(4)) * (4 - turn) / 2)],
};

describe("Geometry and calculus graph follow-ups", () => {
  for (const slug of Object.keys(cases) as Skill[]) {
    it(slug + " asks a solvable follow-up after the slider reaches its goal", () => {
      const graph = topicGraph(slug)!;
      const at = (x: number) => graphValue(graph, x);
      const stops = Array.from({ length: (graph.xMax - graph.xMin) / graph.step + 1 },
        (_, index) => graph.xMin + index * graph.step);
      const hits = stops.filter(x => at(x) === graph.goalY);
      expect(hits).toHaveLength(1);

      const { answer, unit, prompt, hint, explanation } = geometryPredictions[slug];
      const [expectedUnit, solve] = cases[slug];
      expect(answer).toBe(solve(hits[0], at));
      expect(unit).toBe(expectedUnit);
      expect(String(answer)).toMatch(/^-?\d{1,4}$/);
      expect(unit.length).toBeLessThanOrEqual(12);
      expect(prompt.length).toBeLessThanOrEqual(145);
      expect(hint.length).toBeLessThanOrEqual(135);
      expect(explanation.length).toBeLessThanOrEqual(210);
      for (const text of [prompt, hint, explanation]) {
        expect(text.trim()).toBeTruthy();
        expect(text).not.toMatch(/[$*_#]/);
      }
      const hintedNumbers = hint.replaceAll("−", "-").match(/-?\d+/g) ?? [];
      expect(hintedNumbers).not.toContain(String(answer));
    });
  }
});
