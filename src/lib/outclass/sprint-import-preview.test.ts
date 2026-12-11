import { describe, expect, it } from "vitest";
import { sprintImportBridge, sprintImportStates } from "./sprint-import-preview";
import type { OutclassSkillNode } from "./types";

const ratios: OutclassSkillNode = {
  id: "a", slug: "math-ratios", title: "Ratios", subject_id: "math",
  tier: "middle_school", grade_equivalent: 7, irt_difficulty: -1.85, prerequisite_ids: [],
};
const graph: OutclassSkillNode = {
  ...ratios, id: "b", slug: "math-linear-graphs", title: "Linear graphs", grade_equivalent: 8,
  irt_difficulty: -1.15, prerequisite_ids: [ratios.id],
};
const unrelated: OutclassSkillNode = {
  ...ratios, id: "c", slug: "math-mean", title: "Arithmetic mean",
};
const nodes = [ratios, graph, unrelated];
const probe = (skill: OutclassSkillNode, correct: boolean | null) => ({
  skill_node_id: skill.id, subject: skill.subject_id, correct,
});

describe("sprint baseline and lesson preview", () => {
  it("requires confirmation before promising a bridge, and omits skips and unrelated evidence", () => {
    const isolated = [probe(ratios, true), probe(unrelated, false), probe(graph, null)];
    expect(sprintImportBridge(isolated, nodes, [])).toBeNull();
    expect(sprintImportStates(isolated, nodes).map(item => item.status)).toEqual(["in_progress", "in_progress"]);
    expect(sprintImportStates([{ ...probe(ratios, true), subject: "reading" }], nodes)).toEqual([]);
  });

  it("anchors the tested foundation when a harder application succeeds", () => {
    const observations = [probe(ratios, true), probe(graph, true)];
    expect(sprintImportBridge(observations, nodes, [])).toMatchObject({
      source: { id: "a", status: "mastered" }, target: { id: "b", status: "in_progress" },
    });
    expect(sprintImportStates(observations, nodes)[0].mastery_prob).toBeCloseTo(7.36 / 8.36);
    expect(sprintImportStates([probe(graph, true), probe(graph, true)], nodes)).toMatchObject([
      { skill_node_id: "b", status: "mastered" },
    ]);
  });

  it("confirms gaps with a second miss or a tested prerequisite and holds conflicting evidence open", () => {
    const boundary = [probe(ratios, true), probe(graph, false), probe(ratios, true)];
    expect(sprintImportBridge(boundary, nodes, [])).toMatchObject({
      source: { id: "a", status: "mastered" }, target: { id: "b", status: "gap" },
    });
    expect(sprintImportStates([probe(ratios, false), probe(ratios, false)], nodes)[0].status).toBe("gap");
    expect(sprintImportStates([probe(ratios, false), probe(graph, true)], nodes)[0].status).toBe("in_progress");
    expect(sprintImportStates([probe(ratios, false), probe(ratios, true)], nodes)[0].status).toBe("in_progress");
  });
});
