import { describe, expect, it } from "vitest";
import type { DashboardBridge, DashboardNode } from "../dashboard";
import { readLessonRouteId } from "../lessons/route-id";
import { resumePath, studyPath, type SavedPath } from "./plan";

function skill(index: number, title: string, subject: DashboardNode["subject_id"], grade: number,
  parent?: DashboardNode, status: DashboardNode["status"] = "unmapped"): DashboardNode {
  return {
    id: `00000000-0000-4000-8000-00000000000${index}`, slug: `${subject}-${index}`, title, subject_id: subject,
    tier: "middle_school", grade_equivalent: grade, irt_difficulty: -1, prerequisite_ids: parent ? [parent.id] : [],
    status, masteryProbability: status === "mastered" ? 0.96 : 0, missedPrompts: ["Private synthetic response"],
  };
}

const count = skill(1, "Count units", "math", 2);
const scale = skill(2, "Use ratios", "math", 4, count);
const measure = skill(3, "Measure volume", "science", 6, scale);
const goal = skill(4, "Compare densities", "science", 8, measure);
const path = [goal, measure, scale, count];
const saved: SavedPath = { target_node_id: goal.id, weekly_minutes: 60, started_at: "2026-01-02T00:00:00Z" };
const options: Parameters<typeof resumePath>[2] = {
  grades: {}, grade: null, brandedHost: false, bridges: [], dueIds: new Set(),
};
const summary = { title: goal.title, mastered: 0, total: 4, complete: false, weeklyMinutes: 60 };

describe("Resume a saved path on Learn", () => {
  it("starts at the saved goal’s foundation even when an unrelated gap, bridge and review compete", () => {
    const source = skill(5, "Draw shadows", "arts", 2, undefined, "mastered");
    const target = skill(6, "Paint a portrait", "arts", 3, source, "gap");
    const nodes = [target, source, ...path];
    const bridges: DashboardBridge[] = [{ source, target, widget: "visual_bridge", concept: "Private synthetic bridge" }];
    const result = resumePath(nodes, saved, { ...options, bridges, dueIds: new Set([source.id]) });
    expect(result).toEqual({
      ...summary,
      step: {
        id: count.id, title: count.title, kind: "practice", minutes: 10, shortcut: false,
        href: "/outclass/learn/check/" + count.id + "?mode=practice", reason: expect.any(String),
      },
    });
    expect(JSON.stringify(result)).not.toContain("Private synthetic");
  });

  it("uses the goal subject’s level across subjects and takes the same safe shortcut as the full planner", () => {
    const context = { ...options, brandedHost: true, grade: 3, grades: { math: 1, science: 7 } };
    const full = studyPath(path, goal.id, saved.weekly_minutes, { ...context, grade: 7 })!;
    expect(full.shortcut?.node.id).toBe(measure.id);
    expect(resumePath(path, saved, context)).toEqual({
      ...summary, basicsHref: "/learn/check/" + count.id,
      step: {
        id: measure.id, title: measure.title, kind: "check", minutes: 4, shortcut: true,
        href: "/learn/check/" + measure.id, reason: full.shortcut!.reason,
      },
    });
  });

  it("falls back to the profile grade only when the subject estimate is missing, preserving grade zero", () => {
    const context = { ...options, grade: 7, grades: { math: 10, science: null } };
    expect(resumePath(path, saved, context)?.step).toMatchObject({ id: measure.id, shortcut: true });
    const zero = { ...context, grades: { math: 10, science: 0 } };
    expect(resumePath(path, saved, zero)?.step).toMatchObject({ id: count.id, kind: "practice", shortcut: false });
    expect(resumePath(path, saved, { ...options, grade: 0 })?.step).toMatchObject({ id: count.id, kind: "practice", shortcut: false });
  });

  it.each(["gap", "in_progress"] as const)("never skips a foundation marked %s", status => {
    const nodes = path.map(node => node.id === count.id ? { ...node, status } : node);
    const result = resumePath(nodes, saved, { ...options, grade: 12, dueIds: new Set([count.id]) });
    expect(result?.step).toMatchObject({ id: count.id, kind: "practice", shortcut: false });
  });

  it("resumes the right lesson only from a mastered source and keeps private evidence off the card", () => {
    const source = skill(5, "Group shapes", "arts", 1, undefined, "mastered");
    const bridge: DashboardBridge = { source, target: count, widget: "code_sandbox", concept: "Private synthetic bridge" };
    const context = { ...options, bridges: [bridge], brandedHost: true };
    const result = resumePath([source, ...path], saved, context);
    expect(result?.step).toEqual({
      id: count.id, title: count.title, kind: "lesson", minutes: 12, shortcut: false,
      href: `/learn/${source.id}~${count.id}~code_sandbox`, reason: expect.stringContaining(source.title),
    });
    expect(readLessonRouteId(result!.step!.href.slice("/learn/".length))).toEqual({
      sourceId: source.id, targetId: count.id, widget: "code_sandbox",
    });
    expect(JSON.stringify(result)).not.toContain("Private synthetic");
    const unfinished = { ...source, status: "in_progress" as const };
    expect(resumePath([unfinished, ...path], saved, {
      ...context, bridges: [{ ...bridge, source: unfinished }],
    })?.step?.kind).toBe("practice");
  });

  it("puts a due prerequisite review before a shortcut and recalculates after the review", () => {
    const nodes = path.map(node => node.id === count.id ? { ...node, status: "mastered" as const } : node);
    const context = { ...options, grade: 9 };
    expect(resumePath(nodes, saved, { ...context, dueIds: new Set([count.id]) })).toMatchObject({
      mastered: 1, total: 4, complete: false,
      step: { id: count.id, kind: "review", minutes: 2, shortcut: false, href: "/outclass/review/" + count.id },
    });
    expect(resumePath(nodes, saved, context)?.step).toMatchObject({ id: measure.id, kind: "check", shortcut: true });
  });

  it("keeps a reached goal complete during review and stops offering work once nothing is due", () => {
    const nodes = path.map(node => ({ ...node, status: "mastered" as const }));
    const reached = { ...summary, mastered: 4, complete: true };
    expect(resumePath(nodes, saved, { ...options, brandedHost: true, dueIds: new Set([goal.id]) })).toMatchObject({
      ...reached, step: { id: goal.id, kind: "review", href: "/review/" + goal.id, shortcut: false },
    });
    const finished = resumePath(nodes, saved, options);
    expect(finished).toEqual(reached);
    expect(finished?.step).toBeUndefined();
  });

  it("does not turn inferred prerequisites into earned mastery or skip checking the actual goal", () => {
    const advanced = skill(5, "Model buoyancy", "science", 9, goal, "mastered");
    expect(resumePath([...path, advanced], saved, { ...options, grade: 10 })).toMatchObject({
      complete: false, mastered: 0, total: 1, step: { id: goal.id, kind: "check", shortcut: false },
    });
  });

  it("returns no resume card for an absent path, stale target, missing prerequisite or cycle", () => {
    expect(resumePath(path, null, options)).toBeNull();
    expect(resumePath(path.slice(1), saved, options)).toBeNull();
    expect(resumePath(path.slice(0, -1), saved, options)).toBeNull();
    const cycle = [...path.slice(0, -1), { ...count, prerequisite_ids: [goal.id] }];
    expect(resumePath(cycle, saved, options)).toBeNull();
  });
});
