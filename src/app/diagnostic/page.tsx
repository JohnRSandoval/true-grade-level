import { notFound, redirect } from "next/navigation";
import { DiagnosticRunner } from "@/components/DiagnosticRunner";
import { CheckShell } from "@/components/CheckShell";
import { SprintRunner } from "@/components/SprintRunner";
import { RememberPilotHandoff } from "@/components/outclass/marketing/PilotHandoff";
import { getOutclassAdminCredentials } from "@/lib/outclass/admin";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects } from "@/lib/outclass/subjects";
import { safeAcquisitionLabel } from "@/lib/outclass/attribution";
import { awaitingReveal, getPublicSkillMap, resultDestination } from "@/lib/pilot-diagnostic";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readOwnedAttempt } from "@/lib/pilot-storage";
import { SPRINT_SHARE_TOKEN } from "@/lib/sprint/contract";
import { readOwnedSprint, readPublicSprint } from "@/lib/sprint/store";

export const metadata = {
  title: "Adaptive skill check",
  description: "Answer questions at your own pace and see a starting estimate for each subject.",
  robots: { index: false, follow: false },
};

interface Props {
  searchParams: Promise<{ mode?: string; subject?: string; challenge?: string; resume?: string; attempt?: string; from?: string; ref?: string }>;
}

export default async function DiagnosticPage({ searchParams }: Props) {
  const params = await searchParams;
  const requestedAttempt = typeof params.attempt === "string" ? params.attempt : null;
  const owner = requestedAttempt ? await getPilotOwner() : null;
  const sprint = requestedAttempt ? await readOwnedSprint(requestedAttempt, owner) : null;
  if (sprint?.completed_at) redirect(`/r/${sprint.id}`);
  const reopened = requestedAttempt && !sprint ? await readOwnedAttempt(requestedAttempt, owner) : null;
  if (requestedAttempt && !reopened && !sprint) notFound();
  if (reopened?.completed_at) redirect(resultDestination(reopened));
  const mode = reopened?.state.mode ?? (params.mode === "deep" || params.mode === "deep_48" ? "deep_48" : "sprint_12");
  const resume = !reopened && mode === "deep_48" && typeof params.resume === "string" ? params.resume : null;
  if (resume) {
    const prior = await readOwnedAttempt(resume, await getPilotOwner());
    if (!prior?.completed_at || prior.state.mode !== "sprint_12") notFound();
    if (awaitingReveal(prior)) redirect(resultDestination(prior));
  }

  const challengeToken = reopened?.state.challengeToken ?? sprint?.state.challengeToken
    ?? (typeof params.challenge === "string" ? params.challenge : null);
  const challenge = challengeToken ? (SPRINT_SHARE_TOKEN.test(challengeToken)
    ? await readPublicSprint(challengeToken) : await getPublicSkillMap(challengeToken)) : null;
  const useSubjectCheck = Boolean(sprint || (!reopened && mode === "sprint_12" && getOutclassAdminCredentials()));
  const subjects = useSubjectCheck ? assessmentSubjects(await getOutclassSubjects()) : [];
  const initialSubject = subjects.find(subject => subject.id === params.subject)?.id;
  return (
    <CheckShell page="diagnostic" fromOutclass={params.from === "outclass"}>
      {params.from === "outclass" && <RememberPilotHandoff referrer={safeAcquisitionLabel(params.ref) ?? "true-grade-check"} />}
      {useSubjectCheck ? <SprintRunner subjects={subjects} initialSubject={initialSubject}
        challengeToken={challenge?.token ?? null} attemptId={sprint?.id} /> : <DiagnosticRunner
        key={`${mode}:${resume || ""}:${challenge?.token || ""}:${reopened?.id || ""}`}
        mode={mode}
        resume={resume}
        challenge={challenge?.token || null}
        attemptId={reopened?.id}
      />}
    </CheckShell>
  );
}
