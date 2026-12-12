import { describe, expect, it } from "vitest";
import { algebraPredictions } from "./graph-predictions-algebra";
import { graphValue } from "./otto-activity";
import { topicGraph } from "./topic-graphs";

type Slug = keyof typeof algebraPredictions;
type Check = (answer: number, y: (x: number) => number) => void;

// Use the original graph to verify the setup, then check the prediction
// against the new scenario without reading the worked solution.
const checks: Record<Slug, [unit: string, check: Check]> = {
  "math-quadratics": ["", (x, y) => {
    const moved = (input: number) => y(input - 6);
    expect(moved(x - 1)).toBeGreaterThan(moved(x));
    expect(moved(x + 1)).toEqual(moved(x - 1));
  }],
  "math-factoring": ["", (coefficient, y) => {
    expect(y(1)).toBe(0);
    expect(y(4)).toBe(0);
    // The monic quadratic with roots 1 and 7 has constant term 1 × 7.
    for (const root of [1, 7]) expect(root ** 2 + coefficient * root + 7).toBe(0);
  }],
  "math-logarithms": ["", (exponent, y) => {
    expect(y(8)).toBeCloseTo(3);
    expect(2 ** exponent).toBe(8 * 2 * 2);
  }],
  "math-exponential-growth": ["bulbs", (added, y) => {
    expect(y(3)).toBe(24);
    expect(24 + added).toBe(y(5));
  }],
  "math-powers": ["folds", (extra, y) => {
    expect(y(5)).toBe(32);
    expect(32 * 2 ** extra).toBe(256);
  }],
  "math-linear-graphs": ["dollars", (cost, y) => {
    expect(y(7)).toBe(19);
    expect(cost).toBe(y(7) + (12 - 7) * (y(1) - y(0)));
  }],
  "math-slope": ["", (height, y) => {
    expect(y(4)).toBe(0);
    expect(height).toBe(y(4) + 5 * (y(2) - y(1)));
  }],
  "math-equations": ["", (input, y) => {
    expect(y(5)).toBe(13);
    expect(4 * input - 7).toBe(37);
  }],
  "math-inequalities": ["tickets", (tickets, y) => {
    expect(y(6)).toBe(22);
    expect(3 * tickets + 4).toBeLessThanOrEqual(29);
    expect(3 * (tickets + 1) + 4).toBeGreaterThan(29);
  }],
  "math-linear-systems": ["dollars", (cost, y) => {
    const tie = 3;
    expect(y(tie)).toBe(0);
    const visits = tie + 1;
    const a = 5 * visits + 2, b = 2 * visits + 11;
    expect(y(visits)).toBe(a - b);
    expect(cost).toBe(Math.min(a, b));
  }],
  "math-ratios": ["tables", (extra, y) => {
    const original = 8;
    expect(y(original)).toBe(32);
    expect(y(original + extra)).toBeGreaterThanOrEqual(32 + 17);
    expect(y(original + extra - 1)).toBeLessThan(32 + 17);
  }],
};

describe("Otto algebra graph predictions", () => {
  for (const slug of Object.keys(checks) as Slug[]) {
    it(slug + " asks a compact follow-up with the correct signed integer and unit", () => {
      const graph = topicGraph(slug)!;
      const { prompt, answer, unit, hint, explanation } = algebraPredictions[slug];
      const [expectedUnit, check] = checks[slug];
      expect(Number.isInteger(answer) && Math.abs(answer) <= 9999).toBe(true);
      expect(unit).toBe(expectedUnit);
      expect(unit.length).toBeLessThanOrEqual(12);
      expect(prompt.length).toBeLessThanOrEqual(145);
      expect(hint.length).toBeLessThanOrEqual(135);
      expect(explanation.length).toBeLessThanOrEqual(210);
      expect(prompt + hint + explanation).not.toMatch(/[$*\x60]/);
      expect(hint.match(/\d+/g) ?? []).not.toContain(String(Math.abs(answer)));
      check(answer, x => graphValue(graph, x));
    });
  }
});
