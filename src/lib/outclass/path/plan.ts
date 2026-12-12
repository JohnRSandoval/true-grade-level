import { dashboardLessonPath, type DashboardBridge, type DashboardNode, type SubjectGrades } from "../dashboard";
import { prerequisiteMastery } from "../mastery-graph";
import { outclassPath } from "../routing";
import { skillCheckPath } from "../skill-check-contract";
import { strandFor } from "../strands";
import type { OutclassPrimaryGoal, OutclassSubjectId } from "../types";

export const weeklyPaces = [20, 40, 60, 90] as const;
export type WeeklyMinutes = typeof weeklyPaces[number];
export type SavedPath = { target_node_id: string; weekly_minutes: WeeklyMinutes; started_at: string };

export function readPace(value: unknown): WeeklyMinutes | undefined {
  return weeklyPaces.find(minutes => String(minutes) === value);
}

const priority = { mastered: 0, gap: 1, in_progress: 2, unmapped: 3 };

// Only collect the selected goal's prerequisites. At a join, finish both
// branches before their shared child. Never turn a broken graph into a pass.
function route(nodes: DashboardNode[], goal: string) {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const target = byId.get(goal);
  if (!target) return null;
  const remaining = new Set([goal]);
  for (const id of remaining) {
    const node = byId.get(id);
    if (!node) return null;
    for (const prerequisite of node.prerequisite_ids) remaining.add(prerequisite);
  }
  const ordered: DashboardNode[] = [];
  while (remaining.size) {
    const ready = [...remaining].map(id => byId.get(id)!)
      .filter(node => !node.prerequisite_ids.some(id => remaining.has(id)))
      .sort((a, b) => priority[a.status] - priority[b.status]
        || a.grade_equivalent - b.grade_equivalent || a.slug.localeCompare(b.slug))[0];
    if (!ready) return null;
    ordered.push(ready);
    remaining.delete(ready.id);
  }
  const proof = prerequisiteMastery(nodes);
  const likely = ordered.filter(node => node.id !== goal && proof.get(node.id)?.status === "inferred_mastered");
  const required = ordered.filter(node => !likely.includes(node));
  const known = required.filter(node => node.status === "mastered");
  return { target, required, known, likely };
}

export function pathSummary(nodes: DashboardNode[], saved: SavedPath | null) {
  const path = saved && route(nodes, saved.target_node_id);
  return path && saved ? summarize(path, saved) : null;
}

function summarize(path: NonNullable<ReturnType<typeof route>>, saved: SavedPath) {
  return {
    title: path.target.title, weeklyMinutes: saved.weekly_minutes, mastered: path.known.length,
    total: path.required.length, complete: path.known.length === path.required.length,
  };
}

export function suggestGoals(nodes: DashboardNode[], grades: SubjectGrades, profile: {
  current_grade: number | null; primary_goal: OutclassPrimaryGoal | null; focus_subjects: OutclassSubjectId[];
}) {
  const proof = prerequisiteMastery(nodes);
  const goal = profile.primary_goal;
  const focus = new Set(profile.focus_subjects);
  const familiar = new Set(nodes.filter(node => node.status !== "unmapped").map(node => strandFor(node.slug).id));
  const candidates = nodes.flatMap(node => {
    if (node.status === "mastered" || proof.get(node.id)?.status === "inferred_mastered") return [];
    const grade = grades[node.subject_id] ?? profile.current_grade ?? 6;
    const aim = grade + (goal === "fill_gaps" ? 0 : goal === "accelerate" ? 2 : 1);
    if (node.grade_equivalent > aim + 1 && node.status === "unmapped") return [];
    const path = route(nodes, node.id);
    if (!path) return [];
    const repairs = path.required.filter(n => n.status === "gap").length;
    let score = (focus.has(node.subject_id) ? 5 : 0) - Math.abs(node.grade_equivalent - aim);
    if (goal === "fill_gaps" && repairs) score += 6 + Math.min(2, repairs);
    if (goal === "curiosity" && !familiar.has(strandFor(node.slug).id)) score += 3;
    if (goal === "career_skills" && ["engineering", "writing", "math"].includes(node.subject_id)) score += 2;
    if (node.status === "in_progress") score += 1;
    if (path.known.length) score += 1;
    return [{ node, score }];
  }).sort((a, b) => b.score - a.score || a.node.slug.localeCompare(b.node.slug));
  const recommendations = new Map<OutclassSubjectId, DashboardNode>();
  for (const { node } of candidates) {
    if (!recommendations.has(node.subject_id)) recommendations.set(node.subject_id, node);
  }
  return [...recommendations.values()];
}

export const pathActions = { lesson: "Open lesson", review: "Start review", check: "Check skill", practice: "Start practice" };

type Step = {
  node: DashboardNode;
  kind: "review" | "lesson" | "practice" | "check";
  minutes: number;
  href: string;
  reason: string;
};
type Week = { steps: Step[]; minutes: number };

export function studyPath(nodes: DashboardNode[], goal: string, weeklyMinutes: WeeklyMinutes, options: {
  bridges: DashboardBridge[]; dueIds: Set<string>; grade: number | null; brandedHost: boolean;
}) {
  const path = route(nodes, goal);
  if (!path) return null;
  const { brandedHost, dueIds, grade } = options;
  const steps: Step[] = [];
  for (const node of path.required) {
    if (node.status === "mastered") {
      if (dueIds.has(node.id)) steps.push({ node, kind: "review", minutes: 2,
        href: outclassPath("/review/" + node.id, brandedHost), reason: "Due for a memory check" });
      continue;
    }
    const bridge = options.bridges.find(b => b.target.id === node.id && b.source.status === "mastered");
    const next = path.required.find(child => child.prerequisite_ids.includes(node.id));
    if (bridge) {
      steps.push({ node, kind: "lesson", minutes: { visual_bridge: 10, code_sandbox: 12, studio_critique: 14 }[bridge.widget],
        href: dashboardLessonPath(bridge, brandedHost), reason: "Build on “" + bridge.source.title + "”" });
    } else if (node.status !== "unmapped" || grade === null || node.grade_equivalent >= grade) {
      steps.push({ node, kind: "practice", minutes: 10, href: skillCheckPath(node.id, brandedHost, -1),
        reason: node.status === "gap" ? "Revisit a missed skill before moving on"
          : node.status === "in_progress" ? "Finish practicing, then check your work"
            : "Try a guided example, then check your understanding" });
    } else {
      steps.push({ node, kind: "check", minutes: 4, href: skillCheckPath(node.id, brandedHost),
        reason: next ? "A foundation for “" + next.title + "”" : "Check the goal skill directly" });
    }
  }

  // Treat these as rolling estimates. Rebuild after each result so a miss can
  // replace a short check with a lesson, or a new strength can open a bridge.
  const weeks: Week[] = [];
  for (const step of steps) {
    let week = weeks.at(-1);
    if (!week || week.minutes + step.minutes > weeklyMinutes) {
      week = { steps: [], minutes: 0 };
      weeks.push(week);
    }
    week.steps.push(step);
    week.minutes += step.minutes;
  }

  // Let an experienced learner establish a higher starting point with a
  // direct check. Never suggest bypassing a gap or an unfinished prerequisite.
  const shortcut = grade !== null && steps.length > 2 && steps.every(step => step.node.status === "unmapped")
    ? steps.slice(1, -1).filter(step => step.kind === "check" && step.node.grade_equivalent <= grade).at(-1) : undefined;
  const next = steps.at(0);
  return { ...path, weeks, shortcut, next, start: shortcut ?? next, minutes: weeks.reduce((sum, week) => sum + week.minutes, 0) };
}

// Recompute from current evidence on each visit. Send only the visible step
// to Learn, without the underlying skill records or missed prompts.
export function resumePath(nodes: DashboardNode[], saved: SavedPath | null, options: {
  bridges: DashboardBridge[]; dueIds: Set<string>; brandedHost: boolean; grades: SubjectGrades; grade: number | null;
}) {
  if (!saved) return null;
  const goal = nodes.find(node => node.id === saved.target_node_id);
  if (!goal) return null;
  const path = studyPath(nodes, goal.id, saved.weekly_minutes, {
    ...options, grade: options.grades[goal.subject_id] ?? options.grade,
  });
  if (!path) return null;
  const { start } = path;
  return {
    ...summarize(path, saved),
    ...(path.shortcut && { basicsHref: path.next?.href }),
    step: start && {
      id: start.node.id, title: start.node.title, kind: start.kind, minutes: start.minutes,
      href: start.href, reason: start.reason, shortcut: Boolean(path.shortcut),
    },
  };
}
