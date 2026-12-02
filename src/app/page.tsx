import Link from "next/link";
import { ArrowRight, BookOpen, ListChecks, Share2 } from "lucide-react";
import { LandingPreview, type PreviewProfile } from "@/components/LandingPreview";
import { Navbar } from "@/components/Navbar";
import { EmailLinkRedirect } from "@/components/outclass/EmailLinkRedirect";
import { StartForm } from "@/components/StartForm";
import { DOMAIN_ORDER } from "@/lib/domains";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readLatestCompletedAttempt } from "@/lib/pilot-storage";
import { getDemoProfiles } from "@/lib/storage";
import { getPublicCheckResult } from "@/lib/sprint/result-store";
import { readLatestCompletedSprint } from "@/lib/sprint/store";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    icon: ListChecks,
    title: "Questions adapt as you go",
    description: "Each answer helps choose the difficulty of the next question in that subject.",
  },
  {
    icon: Share2,
    title: "Share your shape if you choose",
    description: "Make an anonymous link so a friend can take the check and see both shapes side by side.",
  },
  {
    icon: BookOpen,
    title: "Take your next step",
    description: "Save your map in Outclass to see what you missed and find a lesson that builds on a strength.",
  },
] as const;

function exampleProfiles(): [PreviewProfile, PreviewProfile] {
  const { maya, dev } = getDemoProfiles();
  function profile(name: string, demo: typeof maya): PreviewProfile {
    const scores = Object.fromEntries(DOMAIN_ORDER.map((domain) => {
      const score = demo.domainScores[domain];
      return [domain, { score: score.score, caption: score.gradeEquivalent }];
    })) as PreviewProfile["scores"];
    return { name, scores };
  }
  return [profile("Maya", maya), profile("Dev", dev)];
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ challenge?: string }>;
}) {
  const { challenge } = await searchParams;
  const owner = await getPilotOwner();
  const [challenger, latest, sprint] = await Promise.all([
    typeof challenge === "string" ? getPublicCheckResult(challenge) : null,
    readLatestCompletedAttempt(owner),
    readLatestCompletedSprint(owner),
  ]);
  const latestSprint = sprint?.completed_at && (!latest?.completed_at || Date.parse(sprint.completed_at) >= Date.parse(latest.completed_at));
  const latestId = latestSprint ? sprint.id : latest?.id;
  const openedLesson = !latestSprint && Boolean(latest?.state.lessonOpenedAt);

  return (
    <div className="min-h-screen bg-[#080e1a] text-slate-100">
      <EmailLinkRedirect />
      <a href="#landing-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-blue-200 focus:px-4 focus:py-3 focus:text-slate-950">
        Skip to content
      </a>
      <Navbar active="home" challengeToken={challenger?.map.token} />
      <main id="landing-main" tabIndex={-1} className="mx-auto max-w-[76rem] px-5 pb-10 outline-none sm:px-9">
        <section aria-labelledby="landing-headline" className="grid items-center gap-10 pb-12 pt-12 sm:pb-16 sm:pt-16 lg:grid-cols-[0.91fr_1.09fr] lg:gap-14 lg:pb-20 lg:pt-[4.5rem]">
          <div className="landing-enter">
            <p className="mb-4 text-sm font-semibold text-blue-300">Three-minute adaptive skill check</p>
            <h1 id="landing-headline" className="max-w-[9em] font-serif-display text-[clamp(3.2rem,7vw,6.2rem)] leading-[0.94] tracking-[-0.035em] text-slate-50">
              <span className="block">You are not a</span>{" "}
              <span className="block">flat grade level.</span>
            </h1>
            <p className="mt-5 max-w-[29rem] text-base leading-relaxed text-slate-300 sm:mt-6 sm:text-lg">
              Try questions in reading, writing, math, science, engineering, and arts. See where you showed strength and what to practice next.
            </p>
            <div className="mt-7 sm:mt-8">
              <StartForm challengeToken={challenger?.map.token} />
            </div>
            {latestId && (
              <Link href={`/r/${latestId}${openedLesson ? "/lesson" : ""}`}
                className="group mt-6 inline-flex items-center gap-2 border-t border-slate-800 pt-4 text-sm font-semibold text-blue-300 transition-colors hover:text-blue-100 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">
                {openedLesson ? "Return to your lesson and next-day check" : "Return to your skill map"}
                <ArrowRight className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          <LandingPreview profiles={exampleProfiles()} />
        </section>

        <section id="how-it-works" aria-labelledby="process-title" className="grid scroll-mt-24 gap-8 border-y border-slate-800 py-11 sm:gap-12 sm:py-14 lg:grid-cols-[0.74fr_1.26fr] lg:gap-20">
          <div>
            <h2 id="process-title" className="font-serif-display text-4xl leading-[1.02] tracking-tight text-slate-50 sm:text-5xl">
              How it works
            </h2>
          </div>
          <ol className="divide-y divide-slate-800">
            {STEPS.map(({ icon: Icon, title, description }) => (
              <li key={title} className="grid grid-cols-[2.5rem_1fr] items-start gap-3.5 py-4 first:pt-0 last:pb-0 sm:gap-4 sm:py-5">
                <span className="grid h-10 w-10 place-items-center rounded-lg border border-blue-400/20 bg-blue-400/10 text-blue-300">
                  <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-slate-100">{title}</h3>
                  <p className="mt-1 max-w-[38rem] text-sm leading-relaxed text-slate-300">{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 pt-6 text-xs text-slate-400 sm:text-sm">
          <span>True Grade Level</span>
          <Link href="/r/demo-maya?vs=demo-dev" className="font-medium text-blue-300 hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">
            Compare two example maps
          </Link>
        </footer>
      </main>
    </div>
  );
}
