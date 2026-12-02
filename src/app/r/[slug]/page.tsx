import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ResultDashboard } from "@/components/ResultDashboard";
import { SprintResultDashboard } from "@/components/SprintResultDashboard";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { sprintImportPreview } from "@/lib/outclass/sprint-import-preview";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects } from "@/lib/outclass/subjects";
import { awaitingReveal, getExampleResult, resultDestination, resultEvidence, scoreAttempt, toSkillMap } from "@/lib/pilot-diagnostic";
import { getPilotOwner } from "@/lib/pilot-owner";
import { makeAnswerReview } from "@/lib/pilot-report";
import { ATTEMPT_ID } from "@/lib/pilot-storage";
import type { SprintResult } from "@/lib/sprint/contract";
import { sprintResultMap } from "@/lib/sprint/result-map";
import { getOwnedCheckAttempt, getPublicCheckResult } from "@/lib/sprint/result-store";
import "./result.css";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ vs?: string }>;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const robots = { index: false, follow: false };
  if (ATTEMPT_ID.test(slug)) return { title: "Your skill map", robots, openGraph: null, twitter: null };

  const result = await getPublicCheckResult(slug);
  if (!result) return { title: "Skill map unavailable", robots, openGraph: null, twitter: null };

  const { vs } = await searchParams;
  const other = typeof vs === "string" && vs !== slug ? await getPublicCheckResult(vs) : null;
  const og = new URLSearchParams({ slug });
  if (other) og.set("vs", other.map.token);
  const image = `/api/og?${og}`;
  const title = other ? "Compare skill maps" : "Shared skill map";
  const description = "Explore the shape from a three-minute adaptive check and take the challenge to compare your own.";
  return {
    title, description, robots,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

async function ownedBridge(result: SprintResult) {
  const db = createOutclassAdminClient();
  if (!db) return null;
  const [nodes, edges, subjects] = await Promise.all([
    db.from("outclass_skill_nodes").select("*").order("grade_equivalent").order("slug"),
    db.from("outclass_transfer_edges").select("*"),
    getOutclassSubjects(),
  ]);
  if (nodes.error || edges.error) return null;
  const active = new Set(assessmentSubjects(subjects).map(subject => subject.id));
  return sprintImportPreview(result, nodes.data.filter(node => active.has(node.subject_id)), edges.data).bridge;
}

export default async function ResultPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { vs } = await searchParams;
  const privateId = ATTEMPT_ID.test(slug);
  const owner = privateId ? await getPilotOwner() : null;
  if (privateId && !owner) notFound();
  const owned = owner ? await getOwnedCheckAttempt(slug, owner) : null;
  const attempt = owned?.legacy;
  const sprint = owned?.sprint;
  if (attempt && awaitingReveal(attempt)) redirect(resultDestination(attempt));
  if (privateId && !attempt?.completed_at && !(sprint?.completed_at && sprint.result_json)) notFound();
  const shared = privateId ? null : await getPublicCheckResult(slug);
  if (!privateId && !shared) notFound();
  const comparison = (typeof vs === "string" ? vs : null) || attempt?.state.challengeToken || sprint?.state.challengeToken;
  const ownShareToken = attempt?.share_token ?? sprint?.share_token;
  const secondary = comparison && comparison !== slug && comparison !== ownShareToken
    ? await getPublicCheckResult(comparison) : null;

  const sprintResult = sprint?.completed_at ? sprint.result_json : null;
  const expanded = sprintResult ? sprintResultMap(sprintResult) : shared?.map.version === 2 ? shared.map : null;
  if (expanded) {
    return <div className="min-h-screen">
      <Navbar active="result" />
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <SprintResultDashboard map={expanded} secondary={secondary?.map ?? null}
          owned={sprint && sprintResult ? {
            id: sprint.id, result: sprintResult, shareToken: sprint.share_token, bridge: await ownedBridge(sprintResult),
          } : undefined} />
      </main>
    </div>;
  }

  const result = attempt ? scoreAttempt(attempt) : null;
  const map = result ? toSkillMap(result) : shared?.legacy;
  if (!map) notFound();
  const example = getExampleResult(slug);
  const legacySecondary = secondary?.legacy ?? null;
  const secondaryExample = example && legacySecondary ? getExampleResult(legacySecondary.token) : null;

  return (
    <div className="min-h-screen">
      <Navbar active={map.demoName ? "result" : undefined} />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12">
        <ResultDashboard map={map} secondary={legacySecondary} mixed={secondary?.map.version === 2 ? secondary.map : null}
          exampleEvidence={example ? resultEvidence(example) : undefined}
          secondaryExampleEvidence={secondaryExample ? resultEvidence(secondaryExample) : undefined}
          owned={attempt && result ? {
          id: attempt.id,
          shareToken: attempt.share_token,
          recognized: attempt.state.recognized,
          evidence: resultEvidence(result, Boolean(attempt.state.answerReport)),
          answerReview: attempt.state.answerReport ? makeAnswerReview(result) : null,
          correctCount: result.correctCount,
          lesson: attempt.state.lesson,
          canDeepDive: attempt.state.mode === "sprint_12",
        } : undefined} />
      </main>
    </div>
  );
}
