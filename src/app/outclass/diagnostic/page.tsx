import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClearOnboardingDraft } from "@/components/outclass/ClearOnboardingDraft";
import { DiagnosticRunner } from "@/components/outclass/diagnostic/DiagnosticRunner";
import { OutclassCard } from "@/components/outclass/ui/OutclassCard";
import { TactileLink } from "@/components/outclass/ui/TactileButton";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { diagnosticUuidSchema } from "@/lib/outclass/diagnostic-contract";
import { DiagnosticError, getDiagnosticView } from "@/lib/outclass/diagnostic-store";
import { durationOptions, readDuration } from "@/lib/outclass/onboarding";
import { outclassPath } from "@/lib/outclass/routing";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects } from "@/lib/outclass/subjects";
import "./diagnostic.css";

export const metadata: Metadata = { title: "Skill assessment", robots: { index: false, follow: false } };

export default async function OutclassDiagnostic({ searchParams }: {
  searchParams: Promise<{ duration?: string; session?: string }>;
}) {
  const search = await searchParams;
  const duration = readDuration(search.duration);
  const sessionId = diagnosticUuidSchema.safeParse(search.session).data;
  if (search.session && !sessionId) notFound();
  const params = new URLSearchParams();
  if (duration) params.set("duration", String(duration));
  if (sessionId) params.set("session", sessionId);
  const destination = params.size ? `/diagnostic?${params}` : "/diagnostic";
  const { brandedHost, learnerId } = await requireOutclassAccount(destination);
  const diagnosticPath = outclassPath("/diagnostic", brandedHost);
  const dashboard = outclassPath("/dashboard", brandedHost);
  let initial = null;
  let unavailable = "";

  if (sessionId || duration) {
    try {
      initial = await getDiagnosticView(learnerId, sessionId ? { id: sessionId } : { duration: duration! });
    } catch (error) {
      unavailable = error instanceof DiagnosticError ? error.message : "The assessment is temporarily unavailable.";
    }
    if (sessionId && !initial && !unavailable) notFound();
  }
  const selected = initial?.duration ?? duration;
  const subjects = selected ? assessmentSubjects(await getOutclassSubjects()) : [];

  return (
    <main className="oc-account oc-diagnostic">
      {selected && !unavailable ? (
        <>
          <ClearOnboardingDraft />
          <DiagnosticRunner key={selected} initial={initial} duration={selected} dashboard={dashboard}
            diagnosticPath={diagnosticPath} endpoint={outclassPath("/diagnostic/session", brandedHost)}
            brandedHost={brandedHost} subjects={subjects} />
        </>
      ) : (
        <OutclassCard className="oc-account-card">
          <h1>Skill assessment</h1>
          <p>{unavailable || "Choose how much time you’d like to spend. A longer assessment gives you a more detailed skill map."}</p>
          {!unavailable && <div className="oc-diagnostic-presets">
            {durationOptions.map(option => (
              <TactileLink key={option.value} variant={option.value === 15 ? "primary" : "secondary"}
                href={`${diagnosticPath}?duration=${option.value}`}>
                {option.value} minutes · {option.title}
              </TactileLink>
            ))}
          </div>}
          {unavailable && <TactileLink href={dashboard} variant="secondary">Dashboard</TactileLink>}
        </OutclassCard>
      )}
    </main>
  );
}
