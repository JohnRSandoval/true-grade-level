import { describe, expect, it } from "vitest";
import { stemPredictions } from "./graph-predictions-stem";
import { graphValue } from "./otto-activity";
import { topicGraph } from "./topic-graphs";

type Skill = keyof typeof stemPredictions;

function goal(slug: Skill) {
  const graph = topicGraph(slug)!;
  const hits: number[] = [];
  for (let x = graph.xMin; x <= graph.xMax; x += graph.step) {
    if (graphValue(graph, x) === graph.goalY) hits.push(x);
  }
  expect(hits).toHaveLength(1);
  return { graph, x: hits[0], y: graph.goalY! };
}

describe("science and engineering graph predictions", () => {
  it("scales the mass of a sample beyond the volume range at constant density", () => {
    const { graph, x, y } = goal("science-density");
    const item = stemPredictions["science-density"];
    expect(item.prompt).toContain("14 cm³");
    expect(14).toBeGreaterThan(graph.xMax);
    expect(item.unit).toBe("g");
    expect(item.answer / 14).toBe(y / x);
  });

  it("reverses and doubles force while retaining the cart’s mass", () => {
    const { x, y } = goal("science-forces");
    const item = stemPredictions["science-forces"];
    expect(item.unit).toBe("m/s²");
    expect(x / y).toBe(2);
    expect(item.answer * 2).toBe(-2 * x);
  });

  it("counts additional passes from the state at the goal, without restarting", () => {
    const { x, y } = goal("engineering-loops");
    const item = stemPredictions["engineering-loops"];
    expect(item.unit).toBe("passes");
    expect(y).toBe(17);
    let counter = 2;
    for (let pass = 0; pass < x + item.answer; pass++) counter += 3;
    expect(counter).toBe(38);
  });

  it("appends three one bits to the unsigned goal value", () => {
    const { x, y } = goal("engineering-binary");
    const item = stemPredictions["engineering-binary"];
    expect(item.unit).toBe("");
    expect(y.toString(2)).toBe("1".repeat(x));
    expect(item.answer).toBe(parseInt(y.toString(2) + "111", 2));
  });

  it("counts only new unordered pairs, including the pair of added items once", () => {
    const { x, y } = goal("engineering-complexity");
    const item = stemPredictions["engineering-complexity"];
    let pairs = 0;
    for (let i = 0; i < x + 2; i++) {
      for (let j = i + 1; j < x + 2; j++) pairs++;
    }
    expect(item.unit).toBe("comparisons");
    expect(item.answer).toBe(pairs - y);
  });

  it("measures area lost from the best rectangle at fixed perimeter", () => {
    const { x, y } = goal("engineering-optimization");
    const item = stemPredictions["engineering-optimization"];
    const areas = Array.from({ length: 11 }, (_, i) => {
      const width = i + 1;
      return width * ((24 - 2 * width) / 2);
    });
    expect(y).toBe(Math.max(...areas));
    expect(item.unit).toBe("m²");
    expect(item.answer).toBe(y - areas[x + 2 - 1]);
  });

  it("keeps all six prompts compact and hints free of the numeric solution", () => {
    expect(Object.keys(stemPredictions)).toHaveLength(6);
    for (const { prompt, unit, answer, hint, explanation } of Object.values(stemPredictions)) {
      expect(String(answer)).toMatch(/^-?\d{1,4}$/);
      expect(prompt.length).toBeLessThanOrEqual(145);
      expect(unit.length).toBeLessThanOrEqual(12);
      expect(hint.length).toBeLessThanOrEqual(135);
      expect(explanation.length).toBeLessThanOrEqual(210);
      expect(hint).not.toContain(String(answer));
      expect(explanation.replaceAll("−", "-")).toContain(String(answer));
    }
  });
});
