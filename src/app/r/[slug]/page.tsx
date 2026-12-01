import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ResultDashboard } from "@/components/ResultDashboard";
import { awaitingReveal, getExampleResult, getPublicSkillMap, resultDestination, resultEvidence, scoreAttempt, toSkillMap } from "@/lib/pilot-diagnostic";
import { getPilotOwner } from "@/lib/pilot-owner";
import { makeAnswerReview } from "@/lib/pilot-report";
import { ATTEMPT_ID, readOwnedAttempt } from "@/lib/pilot-storage";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ vs?: string }>;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const robots = { index: false, follow: false };
  if (ATTEMPT_ID.test(slug)) return { title: "Your skill map", robots, openGraph: null, twitter: null };

  const map = await getPublicSkillMap(slug);
  if (!map) return { title: "Skill map unavailable", robots, openGraph: null, twitter: null };

  const { vs } = await searchParams;
  const other = typeof vs === "string" && vs !== slug ? await getPublicSkillMap(vs) : null;
  const og = new URLSearchParams({ slug });
  if (other) og.set("vs", other.token);
  const image = `/api/og?${og}`;
  const title = other ? "Compare skill maps" : "Shared skill map";
  const description = "Explore the shape from a three-minute adaptive check and take the challenge to compare your own.";
  return {
    title, description, robots,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function ResultPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { vs } = await searchParams;
  const privateId = ATTEMPT_ID.test(slug);
  const attempt = privateId ? await readOwnedAttempt(slug, await getPilotOwner()) : null;
  if (privateId && !attempt?.completed_at) notFound();
  if (attempt && awaitingReveal(attempt)) redirect(resultDestination(attempt));
  const result = attempt ? scoreAttempt(attempt) : null;
  const map = result ? toSkillMap(result) : await getPublicSkillMap(slug);
  if (!map) notFound();

  const comparison = (typeof vs === "string" ? vs : null) || attempt?.state.challengeToken;
  const secondary = comparison && comparison !== slug ? await getPublicSkillMap(comparison) : null;
  const example = getExampleResult(slug);
  const secondaryExample = example && secondary ? getExampleResult(secondary.token) : null;

  return (
    <div className="min-h-screen">
      <Navbar active={map.demoName ? "result" : undefined} />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12">
        <ResultDashboard map={map} secondary={secondary}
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
