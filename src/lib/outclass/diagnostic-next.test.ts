import { describe, expect, it, vi } from "vitest";
import { diagnosticNextSteps } from "./diagnostic-next";
import * as graphs from "./topic-graphs";

type Node = Parameters<typeof diagnosticNextSteps>[0][number];
type Skill = Parameters<typeof diagnosticNextSteps>[1][number];

function node(index: number, slug: string, grade: number, parents: Node[] = [], subject: Node["subject_id"] = "math"): Node {
  return {
    id: "00000000-0000-4000-8000-" + String(index).padStart(12, "0"), title: "Skill " + index,
    slug, subject_id: subject, grade_equivalent: grade, prerequisite_ids: parents.map(parent => parent.id),
  };
}

function skill({ id }: Node, status: Skill["status"], missed = false): Skill {
  return { id, status, missed };
}

const ratios = node(1, "math-ratios", 6.5);
const equations = node(2, "math-equations", 7, [ratios]);
const graphsSkill = node(3, "math-linear-graphs", 8, [equations]);
const counting = node(4, "math-count-and-compare", 0);
const reading = node(5, "reading-inference", 5, [], "reading");

describe("diagnostic next steps", () => {
  it("prioritizes a missed foundation through an untested link over a separate earlier gap", () => {
    const nodes = [graphsSkill, equations, counting, ratios];
    const skills = [skill(counting, "gap"), skill(graphsSkill, "gap", true), skill(ratios, "in_progress", true)];
    const expected = [{ id: ratios.id, slug: ratios.slug, title: ratios.title, subject: "math", kind: "practice", graph: true,
      game: { title: "Mix a sunset mural", rounds: 3 } }];
    expect(diagnosticNextSteps(nodes, skills)).toEqual(expected);
    expect(diagnosticNextSteps([...nodes].reverse(), [...skills].reverse())).toEqual(expected);
  });

  it("blocks a dependent subject at a join until a missed prerequisite is revisited", () => {
    const goal = node(6, "science-speed", 8, [equations, counting], "science");
    const other = node(7, "science-weather", 2, [], "science");
    const nodes = [goal, other, counting, equations, ratios];
    const skills = [skill(goal, "gap"), skill(counting, "mastered"), skill(other, "mastered")];
    expect(diagnosticNextSteps(nodes, [...skills, skill(ratios, "in_progress", true)]))
      .toMatchObject([{ id: ratios.id, kind: "practice" }]);
    expect(diagnosticNextSteps(nodes, [...skills, skill(ratios, "mastered")]))
      .toMatchObject([{ id: ratios.id, kind: "challenge" }, { id: goal.id, kind: "practice" }]);
  });

  it("offers practice for misses or gaps, then a check for an unconfirmed pass before any challenge", () => {
    const catalog = [counting, ratios, equations];
    const partial = [skill(ratios, "in_progress"), skill(equations, "mastered")];
    expect(diagnosticNextSteps(catalog, partial)).toMatchObject([{ id: ratios.id, kind: "check" }]);
    for (const concern of [skill(counting, "in_progress", true), skill(counting, "gap")]) {
      expect(diagnosticNextSteps(catalog, [...partial, concern])).toMatchObject([{ id: counting.id, kind: "practice" }]);
    }
  });

  it("returns one public recommendation per tested subject and looks up graphs only for the selected skills", () => {
    const graph = vi.spyOn(graphs, "topicGraph");
    try {
      const nodes = [ratios, graphsSkill, equations, reading, counting].map(n => ({ ...n, internal: "private" }));
      const skills = [ratios, equations, reading].map(n => ({ ...skill(n, "mastered"), prompt: "private", probability: 0.97 }));
      expect(diagnosticNextSteps(nodes, skills)).toEqual([
        { id: reading.id, title: reading.title, slug: reading.slug, subject: "reading", kind: "challenge", graph: false },
        { id: equations.id, title: equations.title, slug: equations.slug, subject: "math", kind: "challenge", graph: true,
          game: { title: "Unlock the arcade", rounds: 3 } },
      ]);
      expect(graph.mock.calls).toEqual([[reading.slug], [equations.slug]]);
    } finally {
      graph.mockRestore();
    }
  });

  it("breaks ties consistently and never upgrades a conflicting miss to mastery", () => {
    const peer = node(6, "math-angles", 6.5);
    const skills = [skill(peer, "mastered"), skill(ratios, "mastered")];
    expect(diagnosticNextSteps([ratios, peer], skills)).toMatchObject([{ id: peer.id, kind: "challenge" }]);
    const miss = skill(ratios, "in_progress", true);
    for (const records of [[miss, ...skills], [...skills, miss]]) {
      expect(diagnosticNextSteps([peer, ratios], records)).toMatchObject([{ id: ratios.id, kind: "practice" }]);
    }
  });

  it("ignores empty, missing, untested, unmapped and malformed records", () => {
    expect(diagnosticNextSteps([counting], [])).toEqual([]);
    expect(diagnosticNextSteps([counting, ratios], [skill(reading, "gap"), skill(ratios, "unmapped", true)])).toEqual([]);
    for (const invalid of [{ slug: "../invalid" }, { title: " " }, { grade_equivalent: NaN }, { id: "bad-id" }]) {
      const malformed = { ...counting, ...invalid };
      expect(diagnosticNextSteps([malformed], [skill(malformed, "gap")])).toEqual([]);
    }
  });

  it("leaves missing prerequisites and cycles out without losing valid results", () => {
    const cycle = { ...ratios, prerequisite_ids: [equations.id] };
    for (const nodes of [[equations], [equations, cycle]]) {
      const skills = [skill(equations, "in_progress"), skill(reading, "gap")];
      expect(diagnosticNextSteps([...nodes, reading], skills)).toMatchObject([{ id: reading.id, kind: "practice" }]);
    }
  });
});
