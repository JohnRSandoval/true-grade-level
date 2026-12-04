import { learnerSkillStates } from "@/lib/outclass/skill-evidence";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dashboardBridges, dashboardGrades, graphForLearner, type DashboardBridge } from "./dashboard";
import { assessmentSubjects, type SubjectOption } from "./subjects";
import { mixedDailyPath } from "./progression";
import { lessonRouteId } from "./lessons/route-id";
import { dueReview } from "./reviews";
import { savedSprintBridge, sprintBaselineResponses } from "./sprint-import-preview";
import type { Database, OutclassSubjectId } from "./types";

async function readMobileMap(db: SupabaseClient<Database>, learner: string, subjects: readonly SubjectOption[], isChild: boolean) {
  const [nodes, states, diagnostic, sprint] = await Promise.all([
    db.from("outclass_skill_nodes").select("*").order("grade_equivalent").order("slug"),
    learnerSkillStates(db, learner),
    db.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json").eq("user_id", learner)
      .eq("status", "completed").neq("duration_minutes", 3).order("completed_at", { ascending: false }).limit(1).maybeSingle(),
    isChild ? null : db.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json,responses_json").eq("user_id", learner)
      .eq("duration_minutes", 3).eq("status", "completed").order("completed_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (nodes.error || states.error || diagnostic.error || (sprint?.error && !diagnostic.data)) return null;
  const graph = graphForLearner(nodes.data, states.data);
  return {
    graph,
    mapped: Boolean(diagnostic.data || sprint?.data),
    grades: dashboardGrades(graph, diagnostic.data ?? undefined, subjects, sprint?.data ?? undefined),
    baseline: sprintBaselineResponses.safeParse(sprint?.data?.responses_json).data,
  };
}

export async function mobileMasteryGrades(db: SupabaseClient<Database>, learner: string, subjects: readonly SubjectOption[], isChild: boolean) {
  return (await readMobileMap(db, learner, subjects, isChild))?.grades ?? null;
}

function mobileBridge({ source, target, widget }: DashboardBridge) {
  return {
    id: lessonRouteId(source.id, target.id, widget), targetId: target.id, title: target.title,
    subject: target.subject_id, strength: source.title,
    minutes: { visual_bridge: 7, code_sandbox: 8, studio_critique: 9 }[widget],
  };
}

export async function mobileLearnHome(db: SupabaseClient<Database>, learner: string, subjects: readonly SubjectOption[],
  isChild: boolean, focus: OutclassSubjectId[]) {
  const [map, ongoing] = await Promise.all([
    readMobileMap(db, learner, subjects, isChild),
    db.from("outclass_diagnostic_sessions").select("id,runner_revision,duration_minutes")
      .eq("user_id", learner).eq("status", "in_progress").in("duration_minutes", [10, 15, 30, 60])
      .contains("runner_state", { version: 1 }).order("started_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const assessment = ongoing.data ? {
    id: ongoing.data.id, revision: ongoing.data.runner_revision, minutes: ongoing.data.duration_minutes,
  } : null;
  const base = { grades: map?.grades ?? null, ongoingAssessment: assessment };
  if (!map?.mapped) return base;
  const [edges, progress, review] = await Promise.all([
    db.from("outclass_transfer_edges").select("*"),
    isChild ? db.rpc("outclass_daily_bridge_progress_for", { learner_id: learner }).single()
      : db.rpc("outclass_daily_bridge_progress").single(),
    dueReview(db, learner).catch(() => null),
  ]);
  const assessed = new Set(assessmentSubjects(subjects).map(subject => subject.id));
  const nodes = map.graph.filter(node => assessed.has(node.subject_id));
  const transfers = edges.data ?? [];
  const bridges = dashboardBridges(nodes, transfers, focus);
  const path = mixedDailyPath(bridges, focus, progress.data?.completed ?? 0);
  const baseline = map.baseline;
  const bridge = baseline ? savedSprintBridge(baseline, nodes, transfers, bridges) : null;
  return { ...base, ...(baseline && { sprintBaseline: {
    bridge: bridge ? mobileBridge(bridge) : null,
    missed: baseline.filter(answer => answer.correct !== true).map(answer => ({
      id: answer.item_id, prompt: answer.prompt, chosenAnswer: answer.choice === null ? null : answer.options[answer.choice],
      correctAnswer: answer.options[answer.correctIndex], explanation: answer.explanation,
    })),
  } }), dailyPlan: {
    bridges: edges.error && !path.length ? null : path.map(mobileBridge),
    completed: progress.data?.completed ?? null,
    review: review?.outclass_skill_nodes ? { id: review.skill_node_id, title: review.outclass_skill_nodes.title } : null,
  } };
}
