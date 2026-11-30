import Link from "next/link";
import { Activity, Share2, Sparkles } from "lucide-react";
import { LandingPreview } from "@/components/LandingPreview";
import { Navbar } from "@/components/Navbar";
import { StartForm } from "@/components/StartForm";
import { getDiagnosticSessionBySlug } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ challenge?: string }>;
}) {
  const { challenge } = await searchParams;

  let challenger: {
    slug: string;
    displayName: string;
    archetypeTitle: string;
  } | null = null;

  if (challenge) {
    const found = await getDiagnosticSessionBySlug(challenge);
    if (found) {
      challenger = {
        slug: found.slug,
        displayName: found.displayName,
        archetypeTitle: found.archetype.title,
      };
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar active="home" />

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
        {/* Asymmetric Dark RPG Hero */}
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold text-blue-300">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
              3-Minute Adaptive Skill Check · Middle School to College
            </div>

            <h1 className="font-serif-display text-5xl leading-[1.02] tracking-tight text-white sm:text-7xl">
              You are not a flat grade level.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Most people are college-level in one skill and middle-school in another—yet
              school locks everyone into one pace. Map your{" "}
              <strong className="text-white">True Grade Level</strong> across 4 domains in
              3 minutes and challenge friends to overlay their shape.
            </p>

            <div className="mt-8">
              <StartForm challenger={challenger} />
            </div>
          </div>

          <div className="lg:col-span-6">
            <LandingPreview />
          </div>
        </section>

        {/* 3-Column Feature Strip */}
        <section className="mt-20 grid gap-5 md:grid-cols-3">
          <div className="glass-panel rounded-3xl p-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
              <Activity className="h-5 w-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-white">
              Feels the test react to you
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Every answer adapts the next question across Math, Systems &amp; CS, Verbal,
              and Science—jumping straight to college challenges when you&apos;re flying.
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Share2 className="h-5 w-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-white">
              One-tap friend overlay
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Drop your link in iMessage or Discord and your glowing stat card previews
              automatically. When friends finish, your shapes superimpose head-to-head.
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-white">
              Close gaps via your peak skill
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              No boring grade-level worksheets. We map concepts from your strongest domain
              directly into your micro-gaps so things click in half the time.
            </p>
          </div>
        </section>

        {/* Bottom CTA Band */}
        <section className="glass-panel mt-14 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="text-xs font-bold tracking-wider text-emerald-400 uppercase">
                Map Your Skill DNA
              </p>
              <p className="mt-2 font-serif-display text-2xl text-white sm:text-3xl">
                &ldquo;A 14-year-old building systems at a College Year 2 level should never
                sit through flat Grade 9 drills.&rdquo;
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                href="/diagnostic"
                className="btn-primary rounded-2xl px-6 py-3.5 text-sm font-bold"
              >
                Start 3-Min Check →
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
