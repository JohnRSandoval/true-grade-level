import { latestMeasuredMap } from "@/lib/outclass/latest-map";
import { learnerSkillStates } from "@/lib/outclass/skill-evidence";
import type { NextRequest } from "next/server";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { dashboardGrades, graphForLearner, peakGradeDelta } from "@/lib/outclass/dashboard";
import { rollingMastery } from "@/lib/outclass/progress-metrics";
import { mapPublicHref } from "@/lib/outclass/public-map";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";

function reply(body: { path: string | null; slug: string | null } | { error: string }, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return reply({ error: "Open your Outclass dashboard and try again." }, 403);
  }
  const brandedHost = await getOutclassHost();
  const session = await getOutclassSession(brandedHost);
  if (session.status === "unavailable") return reply({ error: "Outclass authentication is unavailable." }, 503);
  if (session.status === "signed-out") return reply({ error: "Sign in to share your map." }, 401);
  const { supabase, learnerId: userId } = session;
  if (session.isChild || !userId) return reply({ error: "Public maps are unavailable in this mode." }, 403);

  const form = await request.formData().catch(() => null);
  const action = form?.get("action");
  if (action !== "publish" && action !== "unpublish") return reply({ error: "Choose a sharing action." }, 400);

  const unavailable = "Sharing is temporarily unavailable. Try again shortly.";
  const admin = createOutclassAdminClient();
  if (!admin) return reply({ error: unavailable }, 503);
  if (action === "unpublish") {
    const { error } = await admin.from("outclass_public_maps").delete().eq("user_id", userId);
    return error ? reply({ error: unavailable }, 503) : reply({ slug: null, path: null });
  }

  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [profile, recent, catalog, skills, baseline, sprint, subjects] = await Promise.all([
    supabase.from("outclass_profiles").select("current_grade").eq("user_id", userId).maybeSingle(),
    supabase.from("outclass_progress_events").select("upgraded_skills,observed_mastery_seconds")
      .eq("user_id", userId).gte("occurred_at", weekAgo),
    supabase.from("outclass_skill_nodes").select("*"),
    learnerSkillStates(supabase, userId),
    supabase.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json").eq("user_id", userId)
      .eq("status", "completed").neq("duration_minutes", 3).order("completed_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json").eq("user_id", userId)
      .eq("status", "completed").eq("duration_minutes", 3).maybeSingle(),
    getOutclassSubjects(),
  ]);
  if ([profile, recent, catalog, skills, baseline, sprint].some(result => result.error)) return reply({ error: unavailable }, 503);

  const grades = dashboardGrades(graphForLearner(catalog.data ?? [], skills.data ?? []),
    await latestMeasuredMap(supabase, userId, baseline.data ?? undefined), subjects, sprint.data ?? undefined);
  if (Object.values(grades).every(grade => grade === null)) {
    return reply({ error: "Map at least one subject before sharing." }, 400);
  }
  const { data: slug, error } = await admin.rpc("outclass_publish_map", {
    learner_id: userId,
    skill_grades: grades,
    best_delta: peakGradeDelta(grades, profile.data?.current_grade ?? null),
    skills_per_week: rollingMastery(recent.data ?? []).upgraded,
  });
  if (error) return reply({ error: unavailable }, 503);
  if (!slug) return reply({ error: "Your learner profile is ineligible for public sharing." }, 403);
  return reply({ slug, path: mapPublicHref(slug, brandedHost) });
}
