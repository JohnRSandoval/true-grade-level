import type { NextRequest } from "next/server";
import { guardianInsightsAccess } from "@/lib/outclass/guardian-insights";
import { dashboardGrades, graphForLearner } from "@/lib/outclass/dashboard";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";

export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const access = await guardianInsightsAccess(request);
  if (access instanceof Response) return access;
  const { db, child } = access;
  const [nodes, states, diagnostic, subjects] = await Promise.all([
    db.from("outclass_skill_nodes").select("*").order("grade_equivalent").order("slug"),
    db.from("outclass_user_skill_states").select("skill_node_id,status,mastery_prob").eq("user_id", child),
    db.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json").eq("user_id", child)
      .eq("status", "completed").order("completed_at", { ascending: false }).limit(1).maybeSingle(),
    getOutclassSubjects(),
  ]);
  const headers = { "Cache-Control": "private, no-store" };
  if (nodes.error || states.error || diagnostic.error) return Response.json({ error: "The mastery map could not load." }, { status: 503, headers });
  return Response.json({ grades: dashboardGrades(graphForLearner(nodes.data, states.data), diagnostic.data ?? undefined, subjects) }, { headers });
}
