import type { SupabaseClient } from "@supabase/supabase-js";
import { dashboardGrades, graphForLearner } from "./dashboard";
import type { SubjectOption } from "./subjects";
import type { Database } from "./types";

export async function mobileMasteryGrades(db: SupabaseClient<Database>, learner: string, subjects: readonly SubjectOption[], isChild: boolean) {
  const [nodes, states, diagnostic, sprint] = await Promise.all([
    db.from("outclass_skill_nodes").select("*").order("grade_equivalent").order("slug"),
    db.from("outclass_user_skill_states").select("skill_node_id,status,mastery_prob").eq("user_id", learner),
    db.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json").eq("user_id", learner)
      .eq("status", "completed").neq("duration_minutes", 3).order("completed_at", { ascending: false }).limit(1).maybeSingle(),
    isChild ? null : db.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json").eq("user_id", learner)
      .eq("duration_minutes", 3).eq("status", "completed").maybeSingle(),
  ]);
  if (nodes.error || states.error || diagnostic.error || sprint?.error) return null;
  return dashboardGrades(graphForLearner(nodes.data, states.data), diagnostic.data ?? undefined, subjects, sprint?.data ?? undefined);
}
