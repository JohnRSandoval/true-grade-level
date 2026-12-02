import { describe, expect, it } from "vitest";
import type { DashboardNode } from "./dashboard";
import { prerequisiteMastery } from "./mastery-graph";

function skill(id: string, status: DashboardNode["status"], ...prerequisite_ids: string[]): DashboardNode {
  return {
    id, status, prerequisite_ids, subject_id: "math", slug: id, title: id, tier: "elementary",
    grade_equivalent: 0, irt_difficulty: -1, masteryProbability: status === "mastered" ? 0.95 : 0,
  };
}

describe("prerequisiteMastery", () => {
  it("infers ancestors of a directly mastered node and leaves unrelated branches unmapped", () => {
    const descendant = skill("advanced", "mastered", "intermediate");
    const graph = prerequisiteMastery([
      skill("elementary", "unmapped"), skill("intermediate", "unmapped", "elementary"), descendant,
      skill("sibling", "unmapped", "elementary"), skill("future", "unmapped", "advanced"),
    ]);
    expect(graph.get("advanced")).toEqual({ status: "mastered" });
    expect(graph.get("intermediate")).toEqual({ status: "inferred_mastered", source: descendant });
    expect(graph.get("elementary")).toEqual({ status: "inferred_mastered", source: descendant });
    expect(graph.get("sibling")).toEqual({ status: "unmapped" });
    expect(graph.get("future")).toEqual({ status: "unmapped" });
  });

  it("preserves direct observations, chooses the nearest evidence, and tolerates invalid references", () => {
    const far = skill("advanced", "mastered", "partial");
    const near = skill("near", "mastered", "starter");
    const graph = prerequisiteMastery([
      skill("starter", "unmapped", "missing"),
      skill("partial", "in_progress", "starter", "gap"),
      skill("gap", "gap", "partial"), far, near,
    ]);
    expect(graph.get("starter")).toEqual({ status: "inferred_mastered", source: near });
    expect(graph.get("gap")).toEqual({ status: "gap" });
    expect(graph.get("partial")).toEqual({ status: "in_progress" });
    expect(graph.has("missing")).toBe(false);
  });
});
