import { withinMobileDeadline } from "@/lib/outclass/response-deadline";
import { getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { isOutclassAuthConfigured } from "@/lib/outclass/auth-client";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { readGuardianRequestState } from "@/lib/outclass/guardian";
import { guardianProfileState } from "@/lib/outclass/onboarding";
import { activeStreak } from "@/lib/outclass/progress-metrics";
import { mobileLearnHome } from "@/lib/outclass/mobile-map";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects } from "@/lib/outclass/subjects";

export const dynamic = "force-dynamic";

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

// The onboarding mount receives the same scoped guardian-request cookie as the web wizard.
export function GET() {
  return withinMobileDeadline(bootstrap, "Your learning map took too long to load. Please try again.");
}

async function bootstrap() {
  const subjects = await getOutclassSubjects();
  const common = {
    configured: isOutclassAuthConfigured(),
    enrollment: outclassEnrollment(),
    subjects: assessmentSubjects(subjects),
  };
  const session = await getOutclassSession(await getOutclassHost());
  if (!common.configured || session.status === "signed-out") {
    return reply({ ...common, destination: "welcome", guardianState: await readGuardianRequestState(null) });
  }
  if (session.status !== "verified") return reply({ error: "Your account is temporarily unavailable." }, 503);
  if (session.mode === "guardian") {
    const children = await session.supabase.from("outclass_child_profiles").select("id,display_name,current_grade")
      .eq("guardian_user_id", session.accountId).order("created_at").order("id");
    if (children.error) return reply({ error: "Learner profiles could not be loaded." }, 503);
    return reply({ ...common, destination: "guardian", children: children.data });
  }
  const profile = await session.database.from("outclass_profiles")
    .select("school_status,parent_email,guardian_verified_at,display_name,xp,streak_days,last_active_date,daily_bridge_goal,focus_subjects")
    .eq("user_id", session.learnerId ?? session.accountId).maybeSingle();
  if (profile.error) return reply({ error: "Your learner profile could not be loaded." }, 503);
  const p = profile.data;
  const state = guardianProfileState(p);
  return reply({
    ...common, destination: session.learnerId ? "home" : "setup",
    guardianState: state === "none" ? await readGuardianRequestState(session.accountId) : state,
    guardianAttested: session.claims.user_metadata?.outclass_guardian_attested === true,
    ...(session.learnerId && await mobileLearnHome(session.database, session.learnerId, subjects, session.isChild, p?.focus_subjects ?? [])),
    mapSubjects: subjects, childMode: session.isChild, name: p?.display_name, goal: p?.daily_bridge_goal ?? 3,
    xp: p?.xp ?? 0, streak: activeStreak(p?.streak_days ?? 0, p?.last_active_date ?? null),
  });
}
