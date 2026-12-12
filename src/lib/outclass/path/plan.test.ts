import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dashboardBridges, type DashboardNode } from "../dashboard";
import { pathSummary, readPace, studyPath, suggestGoals, type SavedPath } from "./plan";

function node(id: string, grade: number, parents: string[] = [], status: DashboardNode["status"] = "unmapped"): DashboardNode {
  return { id, slug: id, title: id, grade_equivalent: grade, subject_id: "math", prerequisite_ids: parents,
    tier: "middle_school", irt_difficulty: 0, status, masteryProbability: 0 };
}

const saved: SavedPath = { target_node_id: "goal", weekly_minutes: 20, started_at: "2026-12-11T00:00:00Z" };
const options = { bridges: [], dueIds: new Set<string>(), brandedHost: false, grade: null };
const graph = [
  node("goal", 10, ["left", "right"]), node("left", 8, ["root"]), node("right", 8, ["root"]),
  node("root", 7), node("unrelated", 11, [], "gap"),
];

describe("personalized study paths", () => {
  it("plans every seeded goal in dependency order with distinct skills and bounded weekly work", () => {
    const skills = [...readFileSync("supabase/seed_outclass.sql", "utf8")
      .matchAll(/^  \('([a-z]+)', '([a-z0-9-]+)', .+, '([a-z_]+)', ([.\d]+), ([.\d-]+), '\{([^}]*)\}'\)/gm)]
      .map(([, subject, slug, , grade, , refs]) => ({
        ...node(slug, Number(grade), refs.split(",").filter(Boolean)), subject_id: subject as DashboardNode["subject_id"],
      }));
    expect(skills.length).toBeGreaterThan(150);
    for (const target of skills) {
      const path = studyPath(skills, target.id, 20, options)!;
      const seen = new Set<string>();
      for (const week of path.weeks) {
        expect(week.minutes).toBeLessThanOrEqual(20);
        for (const step of week.steps) {
          expect(seen.has(step.node.id)).toBe(false);
          expect(step.node.prerequisite_ids.every(id => seen.has(id))).toBe(true);
          seen.add(step.node.id);
        }
      }
      expect([...seen].at(-1)).toBe(target.id);
    }
  });

  it("recalculates the schedule when pace or evidence changes and resumes a reopened foundation", () => {
    expect(studyPath(graph, "goal", 20, options)?.weeks).toHaveLength(2);
    expect(studyPath(graph, "goal", 40, options)?.weeks).toHaveLength(1);
    const mastered = graph.map(n => ({ ...n, status: "mastered" as const }));
    expect(pathSummary(mastered, saved)).toMatchObject({ complete: true, total: 4, mastered: 4 });
    const dueIds = new Set(["root", "unrelated"]);
    const review = studyPath(mastered, "goal", 20, { ...options, dueIds })!;
    expect(review.next?.href).toBe("/outclass/review/root");
    expect(review.minutes).toBe(2);
    const reopened = mastered.map(n => n.id === "root" ? { ...n, status: "gap" as const } : n);
    const path = studyPath(reopened, "goal", 20, { ...options, dueIds })!;
    expect(path.next?.href).toBe("/outclass/learn/check/root?mode=practice");
    expect(pathSummary(reopened, saved)).toMatchObject({ complete: false, mastered: 3 });
  });

  it("sets inferred skills aside without claiming mastery and still checks an inferred goal", () => {
    const nodes = [...graph, node("higher", 11, ["goal"], "mastered")];
    expect(pathSummary(nodes, saved)).toMatchObject({ complete: false, mastered: 0, total: 1 });
    const path = studyPath(nodes, "goal", 20, { ...options, grade: 12 })!;
    expect(path.likely).toHaveLength(3);
    expect(path.next?.href).toBe("/outclass/learn/check/goal");
  });

  it("offers an early check for unfamiliar basics but prefers a real bridge after evidence arrives", () => {
    expect(studyPath(graph, "goal", 20, { ...options, grade: 9 })?.shortcut?.kind).toBe("check");
    const nodes = [...graph.slice(0, 2), node("right", 8, ["root"], "gap"), node("root", 7, [], "mastered")];
    const bridges = dashboardBridges(nodes, [], []);
    const path = studyPath(nodes, "goal", 20, { ...options, grade: 9, bridges, brandedHost: true })!;
    expect(path.shortcut).toBeUndefined();
    expect(path.next?.href).toBe("/learn/root~right~visual_bridge");
    expect(path.next?.node.id).toBe("right");
  });

  it("recommends a reachable goal for the learner’s selected subject and intention", () => {
    const nodes = [...graph, { ...node("song", 9), subject_id: "arts" as const }];
    expect(suggestGoals(nodes, { arts: 8 }, { current_grade: 8, primary_goal: "curiosity", focus_subjects: ["arts"] })[0].id).toBe("song");
    expect(suggestGoals(nodes, { math: 10 }, { current_grade: 8, primary_goal: "fill_gaps", focus_subjects: ["math"] })[0].id)
      .toBe("unrelated");
  });

  it("rejects malformed requests and incomplete graphs", () => {
    expect(readPace("20junk")).toBeUndefined();
    expect(readPace("90")).toBe(90);
    expect(pathSummary(graph, null)).toBeNull();
    expect(studyPath(graph.slice(0, 3), "goal", 40, options)).toBeNull();
    expect(studyPath([...graph.slice(0, 3), node("root", 6, ["goal"])], "goal", 40, options)).toBeNull();
  });
});
