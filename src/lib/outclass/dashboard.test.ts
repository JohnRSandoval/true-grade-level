import { describe, expect, it } from "vitest";
import { alternateDashboardBridges, dashboardBridges, dashboardGrades, graphForLearner, peakGradeDelta, projectedGradeGain } from "./dashboard";
import type { OutclassSkillNode } from "./types";

function skill(id: string, subject_id: OutclassSkillNode["subject_id"], grade_equivalent: number, prerequisite_ids: string[] = []): OutclassSkillNode {
  return { id, slug: id, title: id, subject_id, grade_equivalent, tier: grade_equivalent < 6 ? "elementary" : "middle_school",
    prerequisite_ids, irt_difficulty: 0 };
}

describe("learner dashboard", () => {
  it("preserves Kindergarten evidence and overlays verified mastery on diagnostic estimates", () => {
    const graph = graphForLearner([skill("first", "math", 0), skill("second", "science", 8)], [
      { skill_node_id: "first", status: "mastered", mastery_prob: .95 },
      { skill_node_id: "second", status: "mastered", mastery_prob: .94 },
    ]);
    const grades = dashboardGrades(graph, { completed_at: null, subject_scores_json: {
      science: { grade_equivalent: 7 }, reading: { grade_equivalent: 19 },
    } });
    expect(grades.math).toBe(0);
    expect(grades.science).toBe(8);
    expect(grades.reading).toBeNull();
    expect(peakGradeDelta(grades, 5)).toEqual({ subject: "science", delta: 3 });
  });

  it("requires a mastered source and prefers one explicit bridge per target", () => {
    const graph = graphForLearner([
      skill("strength", "math", 6), skill("gap", "science", 7, ["prereq"]),
      skill("prereq", "science", 6), skill("unmapped", "science", 8, ["prereq"]),
    ], [
      { skill_node_id: "strength", status: "mastered", mastery_prob: .97 },
      { skill_node_id: "prereq", status: "mastered", mastery_prob: .9 },
      { skill_node_id: "gap", status: "gap", mastery_prob: .25 },
    ]);
    const bridges = dashboardBridges(graph, [
      { source_node_id: "strength", target_node_id: "gap", bridge_concept: "Transfer", recommended_widget: "code_sandbox" },
      { source_node_id: "gap", target_node_id: "unmapped", bridge_concept: "Not yet", recommended_widget: "studio_critique" },
    ], ["science"]);
    expect(bridges.map(bridge => [bridge.source.id, bridge.target.id, bridge.widget]))
      .toEqual([["strength", "gap", "code_sandbox"], ["prereq", "unmapped", "visual_bridge"]]);
  });

  it("only projects growth after a week with a comparable subject", () => {
    const earlier = { completed_at: "2026-11-01T00:00:00Z", subject_scores_json: { math: { grade_equivalent: 7 } } };
    const later = { completed_at: "2026-11-15T00:00:00Z", subject_scores_json: { math: { grade_equivalent: 8 } } };
    expect(projectedGradeGain([later, earlier])).toBe(0.5);
    expect(projectedGradeGain([{ ...later, completed_at: "2026-11-04T00:00:00Z" }, earlier])).toBeNull();
    expect(projectedGradeGain([{ ...later, subject_scores_json: {} }, earlier])).toBeNull();
  });

  it("chooses distinct focus subjects for alternate bridges and fills from other available gaps", () => {
    const graph = graphForLearner([
      skill("source", "reading", 4),
      skill("hero", "math", 5, ["source"]),
      skill("favorite1", "writing", 5, ["source"]),
      skill("favorite2", "writing", 5, ["source"]),
      skill("outside", "science", 5, ["source"]),
    ], [
      { skill_node_id: "source", status: "mastered", mastery_prob: .96 },
      { skill_node_id: "hero", status: "gap", mastery_prob: .15 },
    ]);
    const bridges = dashboardBridges(graph, [], ["math", "writing"]);
    expect(bridges[0].target.id).toBe("hero");
    expect(alternateDashboardBridges(bridges, ["math", "writing"]).map(bridge => bridge.target.id))
      .toEqual(["favorite1", "outside"]);
    expect(alternateDashboardBridges(bridges.filter(bridge => bridge.target.id !== "outside"), ["writing"])
      .map(bridge => bridge.target.id)).toEqual(["favorite1", "favorite2"]);
  });
});
