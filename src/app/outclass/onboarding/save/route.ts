import { photoReference, photoSignup, photoDestination } from "@/lib/outclass/work-review/handoff";
import type { NextRequest } from "next/server";
import { activationCookie, metricsCookie } from "@/lib/outclass/analytics";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { readAcquisition } from "@/lib/outclass/attribution";
import {
  getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost, outclassAuthRedirect,
} from "@/lib/outclass/auth";
import { resolveOutclassFamily } from "@/lib/outclass/family";
import { getImportedPriors } from "@/lib/outclass/import-priors";
import { guardianProfileState, needsGuardian, onboardingSchema, readDuration } from "@/lib/outclass/onboarding";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return new Response("Invalid request origin", { status: 403 });
  }

  const brandedHost = await getOutclassHost();
  const photos = photoReference(request.nextUrl.searchParams.get("photos"));
  const destination = photos ? photoSignup(photos) : "/onboarding";
  const supabase = await getOutclassAuthClient(brandedHost);
  const verified = await supabase?.auth.getUser();
  const user = verified?.data.user;
  if (!user) return outclassAuthRedirect(outclassLoginPath(brandedHost, destination));

  const onboarding = outclassPath("/onboarding", brandedHost);
  const notice = (message: string) => outclassAuthRedirect(onboarding + "?" + new URLSearchParams({ notice: message, ...(photos && { photos }) }));
  const claims = await supabase?.auth.getClaims();
  if (claims?.error || claims?.data?.claims.sub !== user.id) return notice("family_unavailable");
  const family = await resolveOutclassFamily(claims.data.claims);
  if (!family) return notice("family_unavailable");
  if (family.mode === "guardian") return outclassAuthRedirect(outclassPath("/guardian", brandedHost));
  if (family.mode === "child") return outclassAuthRedirect(outclassPath("/dashboard", brandedHost));
  if (photos && family.canLearn) return outclassAuthRedirect(outclassPath(photoDestination(photos), brandedHost));
  const form = await request.formData().catch(() => null);
  if (!form) return notice("invalid_profile");

  const admin = createOutclassAdminClient();
  if (!admin) return notice("profile_config");
  const profile = await admin.from("outclass_profiles").select("school_status,parent_email,guardian_verified_at")
    .eq("user_id", user.id).maybeSingle();
  if (profile.error) return notice("profile_failed");
  const guardianState = guardianProfileState(profile.data);
  if (guardianState === "pending") return notice("guardian_required");

  const grade = form.get("currentGrade");
  const input = onboardingSchema.safeParse({
    schoolStatus: form.get("schoolStatus"),
    currentGrade: typeof grade === "string" && /^\d+$/.test(grade) ? Number(grade) : null,
    age: form.get("age") || null,
    primaryGoal: form.get("primaryGoal"),
    focusSubjects: form.getAll("focusSubjects"),
    duration: readDuration(form.get("duration")),
    importSlug: form.get("importSlug") || null,
    guardianApproval: guardianState === "approved",
  });
  if (!input.success) return notice("invalid_profile");

  const data = input.data;
  const subjects = await getOutclassSubjects();
  if (data.focusSubjects.some(id => !subjects.some(subject => subject.id === id))) return notice("invalid_profile");
  const guardian = needsGuardian(data.schoolStatus, data.age) || guardianState === "approved";
  if (photos && guardian) return notice("guardian_required");
  let priors: Awaited<ReturnType<typeof getImportedPriors>> = null;
  if (data.importSlug && !guardian) {
    priors = await getImportedPriors(data.importSlug).catch(() => null);
    if (!priors) return notice("import_unavailable");
  }

  const { error } = await admin.from("outclass_profiles").upsert({
    user_id: user.id,
    school_status: data.schoolStatus,
    current_grade: data.currentGrade,
    primary_goal: data.primaryGoal,
    focus_subjects: data.focusSubjects,
    ...(priors && { imported_subject_priors: priors }),
  }, { onConflict: "user_id" });
  if (error) return notice("profile_failed");
  const acquisition = !guardian && readAcquisition(form.get("acquisition"));
  if (acquisition && !profile.data?.school_status) {
    const { error: attributionError } = await admin.rpc("outclass_record_acquisition", {
      learner_id: user.id, first_touch: acquisition,
    });
    if (attributionError) console.error("Could not record Outclass first touch", attributionError.code);
  }

  const response = outclassAuthRedirect(outclassPath(photos ? photoDestination(photos) : `/diagnostic?duration=${data.duration}`, brandedHost));
  if (!guardian && !profile.data?.school_status && request.cookies?.get(metricsCookie)?.value === "yes") {
    response.headers.append("Set-Cookie", activationCookie + "=1; Max-Age=120; Path=/; Secure; SameSite=Lax");
  }
  return response;
}
