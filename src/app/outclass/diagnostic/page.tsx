import type { Metadata } from "next";
import Link from "next/link";
import { ClearOnboardingDraft } from "@/components/outclass/ClearOnboardingDraft";
import { OutclassCard } from "@/components/outclass/ui/OutclassCard";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { durationOptions, readDuration } from "@/lib/outclass/onboarding";
import { outclassPath } from "@/lib/outclass/routing";

export const metadata: Metadata = { title: "Baseline diagnostic", robots: { index: false, follow: false } };

export default async function OutclassDiagnostic({ searchParams }: {
  searchParams: Promise<{ duration?: string }>;
}) {
  const duration = readDuration((await searchParams).duration);
  const destination = duration ? `/diagnostic?duration=${duration}` : "/diagnostic";
  const { brandedHost } = await requireOutclassAccount(destination);
  const option = durationOptions.find(item => item.value === duration);

  return (
    <main className="oc-account">
      <OutclassCard className="oc-account-card">
        {option && <ClearOnboardingDraft />}
        <h1>{option ? `${option.title} baseline` : "Baseline diagnostic"}</h1>
        <p>{option ? `You selected the ${option.value}-minute baseline. The diagnostic runner is coming in a separate release.`
          : "Choose your baseline length during onboarding."}</p>
        <Link href={outclassPath(option ? "/dashboard" : "/onboarding", brandedHost)} className="oc-inline-link">
          {option ? "Back to your account" : "Continue to onboarding"}
        </Link>
      </OutclassCard>
    </main>
  );
}
