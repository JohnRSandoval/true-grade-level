import { describe, expect, it } from "vitest";
import { dashboardBridges, dashboardGrades, type DashboardNode } from "./dashboard";
import { practiceAfterCheck, learningPlan, skillMissions, strandProgress, subjectCoverage } from "./learning-plan";
import { mixedDailyPath } from "./progression";
import { studyGuide, tutorContext, tutorStarters } from "./tutor";

const math = (id: string, status: DashboardNode["status"], grade: number, ...parents: string[]): DashboardNode => ({
  id, slug: "math-" + id, title: id, status, subject_id: "math", grade_equivalent: grade, prerequisite_ids: parents,
  irt_difficulty: 0, masteryProbability: 0.5, tier: "middle_school",
});

describe("adaptive plan", () => {
  const nodes = [
    math("fraction-units", "unmapped", 3), math("fractions", "mastered", 6, "fraction-units"),
    math("ratios", "gap", 7, "fractions"), math("slope", "gap", 8, "ratios"),
    math("linear-graphs", "unmapped", 8, "slope"), math("mean", "in_progress", 6),
    math("median", "unmapped", 7), math("angles", "unmapped", 6), math("derivatives", "unmapped", 14),
  ];
  it("keeps inferences out of milestones and makes independent checks available without a bridge", () => {
    const plan = learningPlan(nodes, { math: 7 }, ["math"]);
    expect(plan.strands.find(s => s.id === "math/fractions")).toMatchObject({
      assessed: 1, mastered: 1, untested: 1, inferred: 1,
    });
    expect(plan.ranks.map(rank => rank.value)).toEqual([4, 1, 0]);
    expect(plan.missions.map(m => [m.kind, m.target.id])).toEqual([
      ["repair", "ratios"], ["confirm", "mean"], ["explore", "angles"],
    ]);
    expect(skillMissions([math("fractions", "in_progress", 6)], {}, [])[0].kind).toBe("confirm");
    expect(skillMissions([math("ratios", "unmapped", 7)], {}, [])).toEqual([]);
  });
  it("won't bypass a known gap through a transfer edge or jump to an unrelated grade", () => {
    const bridges = dashboardBridges(nodes, ["linear-graphs", "slope", "fraction-units"].map(target_node_id => ({
      source_node_id: "fractions", target_node_id, recommended_widget: "visual_bridge", bridge_concept: "Try a new idea.",
    })), []);
    expect(bridges.map(b => b.target.id)).toEqual(["ratios"]);
    const other = { ...bridges[0], target: { ...nodes[4], subject_id: "science" as const } };
    expect(mixedDailyPath([other, ...bridges], ["science"], 1)[0].target.id).toBe("ratios");
    const grades = dashboardGrades([...nodes, math("graph-theory", "mastered", 16)],
      { completed_at: null, subject_scores_json: { math: { grade_equivalent: 7 } } });
    expect(grades.math).toBe(8);
  });
  it("never sends a missed check forward into a harder dependent skill", () => {
    expect(practiceAfterCheck(nodes, "slope", false)?.id).toBe("ratios");
    const fixed = nodes.map(n => n.id === "ratios" ? math(n.id, "mastered", 7, "fractions") : n);
    expect(practiceAfterCheck(fixed, "ratios", true)?.id).toBe("slope");
    const proven = fixed.map(n => n.id === "fraction-units" ? { ...n, evidence: "inferred_mastered" as const } : n);
    expect(practiceAfterCheck(proven, "slope", false)).toBeUndefined();
    expect(practiceAfterCheck([math("mean", "gap", 7), math("median", "unmapped", 7)], "mean", false)).toBeUndefined();
  });

  it("keeps mapping the same subject without counting inferred foundations or repeating a check", () => {
    const graph = [
      math("ratios", "unmapped", 7), math("slope", "gap", 8, "ratios"),
      math("linear-graphs", "unmapped", 8, "slope"), math("median", "unmapped", 7),
      { ...math("other", "unmapped", 7), subject_id: "science" as const },
    ];
    expect(subjectCoverage(graph, "math", 8, "slope")).toMatchObject({ checked: 1, total: 4, gaps: 1, next: { id: "ratios" } });
    graph[0].status = "mastered";
    expect(subjectCoverage(graph, "math", 8, "ratios").next?.id).toBe("median");
    graph[3].status = "mastered";
    expect(subjectCoverage(graph, "math", 8)).toMatchObject({ checked: 3, next: null });
    graph[1].status = "mastered";
    expect(subjectCoverage(graph, "math", 8).next?.id).toBe("linear-graphs");
    graph[2].status = "mastered";
    expect(subjectCoverage(graph, "math", 8)).toMatchObject({ checked: 4, total: 4, next: null });
    graph[0].status = "unmapped";
    expect(subjectCoverage(graph, "math", 8)).toMatchObject({ checked: 3, next: { id: "ratios" } });
    expect(subjectCoverage([math("derivatives", "unmapped", 14)], "math", 5).next).toBeNull();
  });

  it("uses direct evidence and scaffolded hints without including a previous prompt or revealing keys", () => {
    const graph = nodes.map(n => ({ ...n, missedPrompts: ["A private missed prompt"] }));
    const plan = tutorContext(graph, "slope", "practice", { math: 6 }, ["math"], 7, 0);
    expect(plan.blocking_gap).toBe("ratios");
    expect(plan.mastered_skills).toEqual([{ title: "fractions", subject_id: "math" }]);
    expect(JSON.stringify(plan)).not.toMatch(/private missed prompt|correctIndex|masteryProbability|prerequisite_ids/);
    expect(studyGuide(plan, "practice", 0)).not.toBe(studyGuide(plan, "practice", 1));
    expect(tutorStarters("result", 2, 4)).not.toEqual(tutorStarters("result", 4, 4));
    expect(strandProgress(nodes).reduce((n, s) => n + s.total, 0)).toBe(nodes.length);
  });
});
