import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClearOnboardingDraft } from "@/components/outclass/ClearOnboardingDraft";
import { SubjectPicker, assessmentLink } from "@/components/outclass/diagnostic/SubjectPicker";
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
  searchParams: Promise<{ duration?: string; session?: string; subject?: string }>;
}) {
  const search = await searchParams;
  const duration = readDuration(search.duration);
  const sessionId = diagnosticUuidSchema.safeParse(search.session).data;
  if (search.session && !sessionId) notFound();
  const params = new URLSearchParams();
  if (duration) params.set("duration", String(duration));
  if (sessionId) params.set("session", sessionId);
  else if (typeof search.subject === "string") params.set("subject", search.subject);
  const destination = params.size ? `/diagnostic?${params}` : "/diagnostic";
  const { brandedHost, learnerId } = await requireOutclassAccount(destination);
  const diagnosticPath = outclassPath("/diagnostic", brandedHost);
  const dashboard = outclassPath("/dashboard", brandedHost);
  const subjects = assessmentSubjects(await getOutclassSubjects());
  const scope = sessionId ? undefined : subjects.find(option => option.id === search.subject);
  if (!sessionId && search.subject !== undefined && !scope) notFound();
  let initial = null;
  let unavailable = "";

  if (sessionId || duration) {
    try {
      initial = await getDiagnosticView(learnerId, sessionId ? { id: sessionId } : { duration: duration!, subject: scope?.id });
    } catch (error) {
      unavailable = error instanceof DiagnosticError ? error.message : "The assessment is temporarily unavailable.";
    }
    if (sessionId && !initial && !unavailable) notFound();
  }
  const selected = initial?.duration ?? duration;

  return (
    <main className="oc-account oc-diagnostic">
      {selected && !unavailable ? (
        <>
          <ClearOnboardingDraft />
          <DiagnosticRunner key={initial?.id ?? selected + ":" + (scope?.id ?? "all")} subject={scope?.id} initial={initial} duration={selected} dashboard={dashboard}
            diagnosticPath={diagnosticPath} endpoint={outclassPath("/diagnostic/session", brandedHost)}
            brandedHost={brandedHost} subjects={subjects} />
        </>
      ) : (
        <OutclassCard className="oc-account-card">
          <h1>{scope ? scope.title + " assessment" : "Skill assessment"}</h1>
          {unavailable ? <p role="alert">{unavailable}</p> : <>
            <p>Choose one subject for a closer look or check your skills across all subjects.</p>
            <SubjectPicker base={diagnosticPath} subjects={subjects} selected={scope?.id} />
            <h2 className="oc-assessment-length">How much would you like to cover?</h2>
            <p>Times are estimates. Take as long as you need. {scope
              ? "Each answer helps choose the next " + scope.title + " question. Your other subject estimates stay in place."
              : "Longer assessments explore more topics and check possible gaps."}</p>
          </>}
          {!unavailable && <div className="oc-diagnostic-presets">
            {durationOptions.map(option => (
              <TactileLink key={option.value} variant={option.value === 15 ? "primary" : "secondary"}
                href={assessmentLink(diagnosticPath, option.value, scope?.id)}>
                {option.title} · About {option.value} min
              </TactileLink>
            ))}
          </div>}
          {unavailable && <TactileLink href={dashboard} variant="secondary">Dashboard</TactileLink>}
        </OutclassCard>
      )}
    </main>
  );
}
