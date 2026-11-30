import Link from "next/link";
import { ArrowRight, BookOpen, ChartNoAxesCombined, ListChecks } from "lucide-react";
import { LandingPreview, type PreviewProfile } from "@/components/LandingPreview";
import { Navbar } from "@/components/Navbar";
import { StartForm } from "@/components/StartForm";
import { getPublicSkillMap } from "@/lib/pilot-diagnostic";
import { DOMAIN_ORDER } from "@/lib/domains";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readLatestCompletedAttempt } from "@/lib/pilot-storage";
import { getDemoProfiles } from "@/lib/storage";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    icon: ListChecks,
    title: "Answer 12 adaptive questions",
    description: "Difficulty adjusts within each subject as you go. The sprint is designed to take about three minutes.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "See your grade-level estimates",
    description: "Your map shows one estimate per subject. Open any subject to see which skills you sampled and review your answers.",
  },
  {
    icon: BookOpen,
    title: "Try one next step",
    description: "Use array offsets to learn a math concept, then come back for a fresh question the next day.",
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
  const [challenger, latest] = await Promise.all([
    typeof challenge === "string" ? getPublicSkillMap(challenge) : null,
    getPilotOwner().then(readLatestCompletedAttempt),
  ]);
  const openedLesson = Boolean(latest?.state.lessonOpenedAt);

  return (
    <div className="min-h-screen bg-[#f5f2eb] text-[#182638] selection:bg-blue-200 selection:text-slate-950 [color-scheme:light]">
      <a href="#landing-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-slate-900">
        Skip to content
      </a>
      <Navbar active="home" challengeToken={challenger?.token} />
      <main id="landing-main" tabIndex={-1} className="mx-auto max-w-[76rem] px-5 pb-10 outline-none sm:px-9">
        <section aria-labelledby="landing-headline" className="grid items-center gap-10 pb-12 pt-12 sm:pb-16 sm:pt-16 lg:grid-cols-[0.91fr_1.09fr] lg:gap-14 lg:pb-20 lg:pt-[4.5rem]">
          <div className="landing-enter">
            <h1 id="landing-headline" className="max-w-[9em] font-serif-display text-[clamp(3.2rem,7vw,6.2rem)] leading-[0.94] tracking-[-0.035em] text-[#142235]">
              <span className="block">Find your level</span>
              <span className="block">in each subject.</span>
            </h1>
            <p className="mt-5 max-w-[29rem] text-base leading-relaxed text-[#47566a] sm:mt-6 sm:text-lg">
              See how your skills compare across math, systems, verbal reasoning, and science. Get a personal skill map you can use to choose what to learn next.
            </p>
            <div className="mt-7 sm:mt-8">
              <StartForm challengeToken={challenger?.token} />
            </div>
            {latest && (
              <Link href={`/r/${latest.id}${openedLesson ? "/lesson" : ""}`}
                className="group mt-6 inline-flex items-center gap-2 border-t border-[#dcd9d2] pt-4 text-sm font-semibold text-[#174178] transition-colors hover:text-blue-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700">
                {openedLesson ? "Return to your lesson and next-day check" : "Return to your skill map"}
                <ArrowRight className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          <LandingPreview profiles={exampleProfiles()} />
        </section>

        <section id="how-it-works" aria-labelledby="process-title" className="grid scroll-mt-24 gap-8 border-y border-[#dcd8cf] py-11 sm:gap-12 sm:py-14 lg:grid-cols-[0.74fr_1.26fr] lg:gap-20">
          <div>
            <h2 id="process-title" className="font-serif-display text-4xl leading-[1.02] tracking-tight text-[#142235] sm:text-5xl">
              How it works
            </h2>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#47566a] sm:text-base">
              Start with a quick assessment. Leave with a map and a next step you can try.
            </p>
          </div>
          <ol className="divide-y divide-[#dfdbd3]">
            {STEPS.map(({ icon: Icon, title, description }) => (
              <li key={title} className="grid grid-cols-[2.5rem_1fr] items-start gap-3.5 py-4 first:pt-0 last:pb-0 sm:gap-4 sm:py-5">
                <span className="grid h-10 w-10 place-items-center rounded-lg border border-[#d8dfe8] bg-[#e9eef4] text-[#214679]">
                  <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[#192b40]">{title}</h3>
                  <p className="mt-1 max-w-[38rem] text-sm leading-relaxed text-[#47566a]">{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 pt-6 text-xs text-[#566476] sm:text-sm">
          <span>True Grade Level</span>
          <Link href="/r/demo-maya?vs=demo-dev" className="font-medium text-[#254d87] hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700">
            Compare two example maps
          </Link>
        </footer>
      </main>
    </div>
  );
}
