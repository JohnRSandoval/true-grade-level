import { notFound, redirect } from "next/navigation";
import { DiagnosticRunner } from "@/components/DiagnosticRunner";
import { Navbar } from "@/components/Navbar";
import { awaitingReveal, getPublicSkillMap, resultDestination } from "@/lib/pilot-diagnostic";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readOwnedAttempt } from "@/lib/pilot-storage";

interface Props {
  searchParams: Promise<{ mode?: string; challenge?: string; resume?: string }>;
}

export default async function DiagnosticPage({ searchParams }: Props) {
  const params = await searchParams;
  const mode = params.mode === "deep" || params.mode === "deep_48" ? "deep_48" : "sprint_12";
  const resume = mode === "deep_48" && typeof params.resume === "string" ? params.resume : null;
  if (resume) {
    const prior = await readOwnedAttempt(resume, await getPilotOwner());
    if (!prior?.completed_at || prior.state.mode !== "sprint_12") notFound();
    if (awaitingReveal(prior)) redirect(resultDestination(prior));
  }

  const challenge = typeof params.challenge === "string" ? await getPublicSkillMap(params.challenge) : null;
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12">
        <DiagnosticRunner
          key={`${mode}:${resume || ""}:${challenge?.token || ""}`}
          mode={mode}
          resume={resume}
          challenge={challenge?.token || null}
        />
      </main>
    </div>
  );
}
