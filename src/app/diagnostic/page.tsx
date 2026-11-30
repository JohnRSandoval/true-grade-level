import { DiagnosticRunner } from "@/components/DiagnosticRunner";
import { Navbar } from "@/components/Navbar";
import type { LearnerStage, SubmittedResponseInput } from "@/lib/irt";
import type { DiagnosticMode } from "@/lib/questions";
import { getDiagnosticSessionBySlug } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function DiagnosticPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    name?: string;
    challenge?: string;
    resume?: string;
  }>;
}) {
  const params = await searchParams;
  const isDeep = params.mode === "deep" || params.mode === "deep_48";
  const mode: DiagnosticMode = isDeep ? "deep_48" : "sprint_12";

  let initialName = params.name?.slice(0, 40) || "";
  let initialStage: LearnerStage | null = null;
  let challengedBySlug = params.challenge?.trim() || null;
  let priorResponses: SubmittedResponseInput[] = [];
  let resumedFromSlug: string | null = null;

  if (isDeep && params.resume) {
    const prior = await getDiagnosticSessionBySlug(params.resume);
    if (prior && prior.responses.length > 0 && prior.responses.length < 48) {
      resumedFromSlug = prior.slug;
      initialStage = prior.learnerStage || null;
      priorResponses = prior.responses.map((r) => ({
        questionId: r.questionId,
        selectedIndex: r.selectedIndex,
        responseMs: r.responseMs,
      }));
      if (!initialName && prior.displayName !== "Anonymous Learner") {
        initialName = prior.displayName;
      }
      if (!challengedBySlug && prior.challengedBySlug) {
        challengedBySlug = prior.challengedBySlug;
      }
    }
  }

  let challengerName: string | null = null;
  if (challengedBySlug) {
    const found = await getDiagnosticSessionBySlug(challengedBySlug);
    if (found) {
      challengerName = found.displayName;
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar active="diagnostic" />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12">
        <DiagnosticRunner
          mode={mode}
          initialName={initialName}
          initialStage={initialStage}
          challengedBySlug={challengedBySlug}
          challengerName={challengerName}
          priorResponses={priorResponses}
          resumedFromSlug={resumedFromSlug}
        />
      </main>
    </div>
  );
}
