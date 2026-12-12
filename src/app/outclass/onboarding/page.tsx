import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PhotoSignup } from "@/components/outclass/PhotoSignup";
import { photoDestination, photoReference, photoReturn } from "@/lib/outclass/work-review/handoff";
import { OnboardingFlow } from "@/components/outclass/OnboardingFlow";
import { SprintImportSetup } from "@/components/outclass/SprintImportSetup";
import { sprintIdSchema } from "@/lib/sprint/contract";
import { getOutclassAuthClient, getOutclassHost } from "@/lib/outclass/auth";
import { isOutclassAuthConfigured } from "@/lib/outclass/auth-client";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { resolveOutclassFamily } from "@/lib/outclass/family";
import { readGuardianRequestState } from "@/lib/outclass/guardian";
import { guardianProfileState, importSlugSchema, readOnboardingPreset } from "@/lib/outclass/onboarding";
import { outclassPath } from "@/lib/outclass/routing";
import { ownedSprintBaseline } from "@/lib/outclass/sprint-import";
import { sprintImportSummary } from "@/lib/outclass/sprint-import-preview";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects } from "@/lib/outclass/subjects";
import "./onboarding.css";

export const metadata: Metadata = { title: "Set up your skill map", robots: { index: false, follow: false }, referrer: "strict-origin" };

export default async function OutclassOnboarding({ searchParams }: {
  searchParams: Promise<{
    photos?: string; next?: string; import?: string; notice?: string; role?: string; ref?: string | string[]; goal?: string | string[]; focus?: string | string[];
  }>;
}) {
  const brandedHost = await getOutclassHost();
  const { import: requestedImport, notice, role, ref, goal, focus, photos, next } = await searchParams;
  const photo = photoReference(photos) ?? photoReturn(next);
  const sprintCandidate = sprintIdSchema.safeParse(requestedImport).data;
  const supabase = await getOutclassAuthClient(brandedHost);
  const auth = await supabase?.auth.getClaims();
  const claims = auth?.error ? undefined : auth?.data?.claims;
  const family = claims?.sub ? await resolveOutclassFamily(claims) : undefined;
  if (family?.mode === "guardian") redirect(outclassPath("/guardian", brandedHost));
  if (role === "guardian" && family?.mode === "learner" && family.canLearn) redirect(outclassPath("/dashboard", brandedHost));
  if (family?.mode === "child") redirect(outclassPath("/dashboard", brandedHost));
  if (photo && family?.canLearn) redirect(outclassPath(photoDestination(photo), brandedHost));
  const [profile, subjects, sprint] = await Promise.all([
    claims?.sub ? supabase?.from("outclass_profiles")
      .select("school_status,parent_email,guardian_verified_at").eq("user_id", claims.sub).maybeSingle() : null,
    getOutclassSubjects(),
    sprintCandidate ? ownedSprintBaseline(sprintCandidate) : null,
  ]);
  const profileState = guardianProfileState(profile?.data ?? null);
  const guardianState = profileState !== "none" ? profileState : await readGuardianRequestState(claims?.sub ?? null);
  const email = typeof claims?.email === "string" ? claims.email : null;
  const configured = isOutclassAuthConfigured();
  const enrollment = outclassEnrollment();
  const status = typeof notice === "string" ? notice : undefined;
  if (photo && !requestedImport && !role && family !== null && guardianState === "none") {
    return <PhotoSignup id={photo} brandedHost={brandedHost} configured={configured} signedIn={Boolean(claims?.sub)}
      enrollment={enrollment} subjects={assessmentSubjects(subjects)} notice={status} />;
  }
  if (sprint && sprintCandidate && guardianState === "none" && family !== null && role !== "guardian") {
    return <SprintImportSetup id={sprintCandidate} peak={sprintImportSummary(sprint.result).peak}
      startingGrade={sprint.result.grade} missed={sprint.result.missedCount} brandedHost={brandedHost}
      configured={configured} enrollment={enrollment} email={email} existingProfile={Boolean(profile?.data?.school_status)}
      notice={status} />;
  }

  const claimedSprintIntent = Boolean(sprint || (sprintCandidate && ref === "3min-check"));
  const setupNotice = family === null ? "family_unavailable"
    : claimedSprintIntent && !sprint ? "sprint_unavailable" : status;

  return <OnboardingFlow
    brandedHost={brandedHost}
    configured={configured}
    enrollment={enrollment}
    guardianAttested={claims?.user_metadata?.outclass_guardian_attested === true}
    email={email}
    guardianState={guardianState}
    importCandidate={claimedSprintIntent ? undefined : importSlugSchema.safeParse(requestedImport).data}
    notice={setupNotice}
    preset={readOnboardingPreset({ ref, goal, focus })}
    subjects={assessmentSubjects(subjects)}
    initialRole={profileState !== "none" ? "learner" : role === "guardian" ? "guardian" : setupNotice ? "learner" : undefined}
  />;
}
