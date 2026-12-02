import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingFlow } from "@/components/outclass/OnboardingFlow";
import { getOutclassAuthClient, getOutclassHost } from "@/lib/outclass/auth";
import { isOutclassAuthConfigured } from "@/lib/outclass/auth-client";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { resolveOutclassFamily } from "@/lib/outclass/family";
import { readGuardianRequestState } from "@/lib/outclass/guardian";
import { guardianProfileState, importSlugSchema, readOnboardingPreset } from "@/lib/outclass/onboarding";
import { outclassPath } from "@/lib/outclass/routing";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects } from "@/lib/outclass/subjects";
import "./onboarding.css";

export const metadata: Metadata = { title: "Set up your skill map", robots: { index: false, follow: false } };

export default async function OutclassOnboarding({ searchParams }: {
  searchParams: Promise<{
    import?: string; notice?: string; role?: string; ref?: string | string[]; goal?: string | string[]; focus?: string | string[];
  }>;
}) {
  const brandedHost = await getOutclassHost();
  const { import: requestedImport, notice, role, ref, goal, focus } = await searchParams;
  const supabase = await getOutclassAuthClient(brandedHost);
  const auth = await supabase?.auth.getClaims();
  const claims = auth?.error ? undefined : auth?.data?.claims;
  const family = claims?.sub ? await resolveOutclassFamily(claims) : undefined;
  if (family?.mode === "guardian") redirect(outclassPath("/guardian", brandedHost));
  if (family?.mode === "child") redirect(outclassPath("/dashboard", brandedHost));
  const [profile, subjects] = await Promise.all([
    claims?.sub ? supabase?.from("outclass_profiles")
      .select("school_status,parent_email,guardian_verified_at").eq("user_id", claims.sub).maybeSingle() : null,
    getOutclassSubjects(),
  ]);
  const profileState = guardianProfileState(profile?.data ?? null);

  return <OnboardingFlow
    brandedHost={brandedHost}
    configured={isOutclassAuthConfigured()}
    enrollment={outclassEnrollment()}
    email={typeof claims?.email === "string" ? claims.email : null}
    guardianState={profileState !== "none" ? profileState : await readGuardianRequestState(claims?.sub ?? null)}
    importCandidate={importSlugSchema.safeParse(requestedImport).data}
    notice={family === null ? "family_unavailable" : typeof notice === "string" ? notice : undefined}
    preset={readOnboardingPreset({ ref, goal, focus })}
    subjects={assessmentSubjects(subjects)}
    initialRole={profileState !== "none" ? "learner" : role === "guardian" ? "guardian" : notice || family === null ? "learner" : undefined}
  />;
}
