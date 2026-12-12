import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { dashboardBridges, type DashboardNode, type SubjectGrades } from "../dashboard";
import { isAssessedSubject, subjectLabels } from "../subjects";
import type { Database, OutclassProfile } from "../types";
import { readPace, studyPath, suggestGoals, weeklyPaces, type SavedPath, type WeeklyMinutes } from "./plan";
import { readPath } from "./store";

type Context = {
  db: SupabaseClient<Database>;
  learner: string;
  nodes: DashboardNode[];
  grades: SubjectGrades;
  profile: Pick<OutclassProfile, "current_grade" | "focus_subjects"> & Partial<Pick<OutclassProfile, "primary_goal" | "daily_bridge_goal">>;
  goalSlug?: string | null;
  weeklyMinutes?: number | null;
};

type GoalPreview = {
  id: string;
  slug: string;
  title: string;
  subject: string;
  mastered: number;
  total: number;
  first?: { href: string; reason: string };
  shortcut?: { href: string; title: string; minutes: number };
  steps: { title: string; minutes: number; kind: "practice" | "lesson" | "check" | "review" }[];
  pace: Record<WeeklyMinutes, { weeks: number; firstWeek: number; count: number }>;
};

export type ChatPlan = {
  learner: string;
  goal: GoalPreview;
  alternatives: GoalPreview[];
  weeklyMinutes: WeeklyMinutes;
  saved: SavedPath | null;
  available: boolean;
};

// Resolve a model suggestion against the learner's actual graph. Only the
// bounded previews go back to the chat, never the evidence or full catalog.
export async function chatPlan({ db, learner, nodes: allNodes, grades, profile, goalSlug, weeklyMinutes }: Context): Promise<ChatPlan | undefined> {
  const nodes = allNodes.filter(n => isAssessedSubject(n.subject_id));
  const requested = goalSlug ? nodes.find(n => n.slug === goalSlug) : undefined;
  if (!nodes.length || (goalSlug && !requested)) return;

  const [preference, edges, reviews] = await Promise.all([
    readPath(db, learner),
    db.from("outclass_transfer_edges").select("*"),
    db.from("outclass_user_skill_states").select("skill_node_id")
      .eq("user_id", learner).eq("status", "mastered").lte("next_review_at", new Date().toISOString()),
  ]);

  const { saved, available } = preference;
  const selected = nodes.find(n => n.id === saved?.target_node_id);
  const recommended = suggestGoals(nodes, grades, { ...profile, primary_goal: profile.primary_goal ?? null });
  const target = requested ?? selected ?? recommended[0] ?? nodes.at(-1)!;
  const minutes = readPace(String(weeklyMinutes)) ?? saved?.weekly_minutes
    ?? ({ 1: 20, 3: 40, 5: 60 } as const)[profile.daily_bridge_goal ?? 3] ?? 40;
  const bridges = dashboardBridges(nodes, edges.data ?? [], profile.focus_subjects);
  const dueIds = new Set(reviews.data?.map(row => row.skill_node_id));

  function preview(node: DashboardNode): GoalPreview | null {
    const options = { bridges, dueIds, brandedHost: true, grade: grades[node.subject_id] ?? profile.current_grade };
    const path = studyPath(nodes, node.id, minutes, options);
    if (!path) return null;
    // Scheduling must match /path for every allowed pace. Reuse its planner
    // and send just the totals needed to change the preview immediately.
    const pace = {} as GoalPreview["pace"];
    for (const value of weeklyPaces) {
      const { weeks } = value === minutes ? path : studyPath(nodes, node.id, value, options)!;
      pace[value] = { weeks: weeks.length, firstWeek: weeks[0]?.minutes ?? 0, count: weeks[0]?.steps.length ?? 0 };
    }
    return {
      id: node.id, slug: node.slug, title: node.title, subject: subjectLabels[node.subject_id],
      mastered: path.known.length, total: path.required.length, pace,
      ...(path.next && { first: { href: path.next.href, reason: path.next.reason } }),
      ...(path.shortcut && { shortcut: {
        href: path.shortcut.href, title: path.shortcut.node.title, minutes: path.shortcut.minutes,
      } }),
      steps: path.weeks.flatMap(week => week.steps).slice(0, 3)
        .map(step => ({ title: step.node.title, kind: step.kind, minutes: step.minutes })),
    };
  }

  const goal = preview(target);
  if (!goal) return;
  const related = nodes.filter(n => n.subject_id === target.subject_id && n.status !== "mastered")
    .sort((a, b) => Number(b.prerequisite_ids.includes(target.id)) - Number(a.prerequisite_ids.includes(target.id))
      || Math.abs(a.grade_equivalent - target.grade_equivalent) - Math.abs(b.grade_equivalent - target.grade_equivalent));
  const alternatives: GoalPreview[] = [];
  for (const option of [selected, ...related.slice(0, 2), ...recommended, ...related]) {
    if (!option || option.id === target.id || alternatives.some(n => n.id === option.id)) continue;
    const alternative = preview(option);
    if (alternative) alternatives.push(alternative);
    if (alternatives.length === 4) break;
  }
  return { learner, goal, alternatives, weeklyMinutes: minutes, saved, available };
}
