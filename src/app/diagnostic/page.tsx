import { notFound, redirect } from "next/navigation";
import { DiagnosticRunner } from "@/components/DiagnosticRunner";
import { Navbar } from "@/components/Navbar";
import { RememberPilotHandoff } from "@/components/outclass/marketing/PilotHandoff";
import { safeAcquisitionLabel } from "@/lib/outclass/attribution";
import { awaitingReveal, getPublicSkillMap, resultDestination } from "@/lib/pilot-diagnostic";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readOwnedAttempt } from "@/lib/pilot-storage";

interface Props {
  searchParams: Promise<{ mode?: string; challenge?: string; resume?: string; attempt?: string; from?: string; ref?: string }>;
}

export default async function DiagnosticPage({ searchParams }: Props) {
  const params = await searchParams;
  const requestedAttempt = typeof params.attempt === "string" ? params.attempt : null;
  const reopened = requestedAttempt ? await readOwnedAttempt(requestedAttempt, await getPilotOwner()) : null;
  if (requestedAttempt && !reopened) notFound();
  if (reopened?.completed_at) redirect(resultDestination(reopened));
  const mode = reopened?.state.mode ?? (params.mode === "deep" || params.mode === "deep_48" ? "deep_48" : "sprint_12");
  const resume = !reopened && mode === "deep_48" && typeof params.resume === "string" ? params.resume : null;
  if (resume) {
    const prior = await readOwnedAttempt(resume, await getPilotOwner());
    if (!prior?.completed_at || prior.state.mode !== "sprint_12") notFound();
    if (awaitingReveal(prior)) redirect(resultDestination(prior));
  }

  const challengeToken = reopened ? reopened.state.challengeToken : typeof params.challenge === "string" ? params.challenge : null;
  const challenge = challengeToken ? await getPublicSkillMap(challengeToken) : null;
  return (
    <div className="min-h-screen">
      <Navbar active="diagnostic" />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12">
        {params.from === "outclass" && <RememberPilotHandoff referrer={safeAcquisitionLabel(params.ref) ?? "true-grade-check"} />}
        <DiagnosticRunner
          key={`${mode}:${resume || ""}:${challenge?.token || ""}:${reopened?.id || ""}`}
          mode={mode}
          resume={resume}
          challenge={challenge?.token || null}
          attemptId={reopened?.id}
        />
      </main>
    </div>
  );
}
