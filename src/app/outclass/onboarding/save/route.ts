import type { NextRequest } from "next/server";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import {
  getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost, outclassAuthRedirect,
} from "@/lib/outclass/auth";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { getImportedPriors } from "@/lib/outclass/import-priors";
import { needsGuardian, onboardingSchema, readDuration } from "@/lib/outclass/onboarding";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return new Response("Invalid request origin", { status: 403 });
  }

  const brandedHost = await getOutclassHost();
  const supabase = await getOutclassAuthClient(brandedHost);
  const verified = await supabase?.auth.getUser();
  const user = verified?.data.user;
  if (!user) return outclassAuthRedirect(outclassLoginPath(brandedHost, "/onboarding"));

  const onboarding = outclassPath("/onboarding", brandedHost);
  const notice = (message: string) => outclassAuthRedirect(onboarding + "?" + new URLSearchParams({ notice: message }));
  const form = await request.formData().catch(() => null);
  if (!form) return notice("invalid_profile");

  const grade = form.get("currentGrade");
  const input = onboardingSchema.safeParse({
    schoolStatus: form.get("schoolStatus"),
    currentGrade: typeof grade === "string" && /^\d+$/.test(grade) ? Number(grade) : null,
    age: form.get("age") || null,
    primaryGoal: form.get("primaryGoal"),
    focusSubjects: form.getAll("focusSubjects"),
    duration: readDuration(form.get("duration")),
    importSlug: form.get("importSlug") || null,
    guardianApproval: form.get("guardianApproval") === "yes",
  });
  if (!input.success) return notice("invalid_profile");

  const data = input.data;
  const guardian = needsGuardian(data.schoolStatus, data.age);
  if (guardian && !outclassEnrollment().guardian) return notice("guardian_unavailable");
  if (guardian && (!user.email || !user.email_confirmed_at)) return notice("guardian_required");

  const admin = createOutclassAdminClient();
  if (!admin) return notice("profile_config");
  let priors: Awaited<ReturnType<typeof getImportedPriors>> = null;
  if (data.importSlug) {
    priors = await getImportedPriors(data.importSlug).catch(() => null);
    if (!priors) return notice("import_unavailable");
  }

  const { error } = await admin.from("outclass_profiles").upsert({
    user_id: user.id,
    school_status: data.schoolStatus,
    current_grade: data.currentGrade,
    primary_goal: data.primaryGoal,
    focus_subjects: data.focusSubjects,
    parent_email: guardian ? user.email : null,
    ...(priors && { imported_subject_priors: priors }),
  }, { onConflict: "user_id" });
  if (error) return notice("profile_failed");

  return outclassAuthRedirect(outclassPath(`/diagnostic?duration=${data.duration}`, brandedHost));
}
