import type { Metadata } from "next";
import { OnboardingFlow } from "@/components/outclass/OnboardingFlow";
import { getOutclassAuthClient, getOutclassHost } from "@/lib/outclass/auth";
import { isOutclassAuthConfigured } from "@/lib/outclass/auth-client";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { importSlugSchema } from "@/lib/outclass/onboarding";
import "./onboarding.css";

export const metadata: Metadata = { title: "Set up your skill map" };

export default async function OutclassOnboarding({ searchParams }: {
  searchParams: Promise<{ import?: string; notice?: string }>;
}) {
  const brandedHost = await getOutclassHost();
  const { import: requestedImport, notice } = await searchParams;
  const supabase = await getOutclassAuthClient(brandedHost);
  const auth = await supabase?.auth.getClaims();
  const claims = auth?.data?.claims;

  return <OnboardingFlow
    brandedHost={brandedHost}
    configured={isOutclassAuthConfigured()}
    enrollment={outclassEnrollment()}
    email={!auth?.error && typeof claims?.email === "string" ? claims.email : null}
    importCandidate={importSlugSchema.safeParse(requestedImport).data}
    notice={typeof notice === "string" ? notice : undefined}
  />;
}
