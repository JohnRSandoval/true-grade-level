"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { Check, ChevronDown, ChevronUp, Download, Swords, X } from "lucide-react";
import {
  compareProfiles,
  getGradeDeltaBadge,
  LEARNER_STAGE_LABELS,
  type DiagnosticResult,
} from "@/lib/irt";
import { DOMAIN_META, type DomainId } from "@/lib/questions";
import { shareDiagnosticResult } from "@/lib/shareResult";
import { SpikyRadarChart } from "./SpikyRadarChart";
import { SubSkillDrawer } from "./SubSkillDrawer";
import { WaitlistGate } from "./WaitlistGate";

interface ResultDashboardProps {
  primary: DiagnosticResult;
  secondary?: DiagnosticResult | null;
  animateReveal?: boolean;
}

export function ResultDashboard({
  primary,
  secondary = null,
  animateReveal = true,
}: ResultDashboardProps) {
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [justShared, setJustShared] = useState(false);
  const [expandedDomain, setExpandedDomain] = useState<DomainId | null>(
    primary.topDomain,
  );
  const [showBreakdown, setShowBreakdown] = useState(false);
  const confettiFiredRef = useRef(false);

  const comparison = secondary ? compareProfiles(primary, secondary) : null;

  const ogImageUrl = secondary
    ? `/api/og?slug=${encodeURIComponent(primary.slug)}&vs=${encodeURIComponent(secondary.slug)}`
    : `/api/og?slug=${encodeURIComponent(primary.slug)}`;

  const firstA = primary.displayName.split(" ")[0] || primary.displayName;
  const firstB = secondary
    ? secondary.displayName.split(" ")[0] || secondary.displayName
    : "";

  const peakAxis = primary.domainScores[primary.topDomain];
  const lowAxis = primary.domainScores[primary.gapDomain];
  const deltaBadge = getGradeDeltaBadge(primary);

  const deltaA = comparison
    ? comparison.axisDeltas.find((d) => d.domain === comparison.aTeachesB)
    : null;
  const deltaB = comparison
    ? comparison.axisDeltas.find((d) => d.domain === comparison.bTeachesA)
    : null;

  // Choreographed reveal confetti burst at ~1.0s
  useEffect(() => {
    if (!animateReveal || confettiFiredRef.current) return;
    confettiFiredRef.current = true;
    const timer = setTimeout(() => {
      try {
        confetti({
          particleCount: 48,
          spread: 66,
          origin: { y: 0.62 },
          colors: ["#3B82F6", "#10B981", "#93C5FD"],
        });
      } catch {
        // ignore in non-canvas environments
      }
    }, 950);
    return () => clearTimeout(timer);
  }, [animateReveal]);

  async function handleChallengeShare(e: React.MouseEvent<HTMLButtonElement>) {
    // Signature animation #5: subtle button micro-confetti + check morph
    try {
      const rect = e.currentTarget.getBoundingClientRect();
      confetti({
        particleCount: 24,
        spread: 50,
        startVelocity: 22,
        origin: {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        },
        colors: ["#3B82F6", "#10B981", "#FFFFFF"],
      });
    } catch {
      // ignore
    }

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const outcome = await shareDiagnosticResult({
      origin,
      primary,
      secondary,
    });
    if (outcome.toast) {
      setJustShared(true);
      setShareToast(outcome.toast);
      setTimeout(() => setJustShared(false), 2400);
      setTimeout(() => setShareToast(null), 3400);
    }
  }

  function handleSelectAxis(domain: DomainId) {
    setExpandedDomain((prev) => (prev === domain ? null : domain));
    const el = document.getElementById(`axis-${domain}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  return (
    <div className="space-y-9">
      {/* HERO RESULT + CHOREOGRAPHED GLOWING RADAR */}
      <section className="grid items-center gap-7 lg:grid-cols-12">
        {/* Left Identity, Archetype & 2-Action Share Bar (snaps in cleanly at 1.2s) */}
        <div
          className={`space-y-5 lg:col-span-6 ${
            animateReveal ? "animate-snap-reveal" : ""
          }`}
          style={animateReveal ? { animationDelay: "1100ms" } : undefined}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-300">
              {secondary
                ? `${firstA} vs. ${firstB} · Friend Overlay`
                : deltaBadge}
            </span>
            {!secondary && primary.learnerStage ? (
              <span className="rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-xs font-semibold text-slate-300">
                {LEARNER_STAGE_LABELS[primary.learnerStage]}
              </span>
            ) : null}
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              {secondary
                ? `${primary.displayName} vs. ${secondary.displayName}`
                : `${primary.displayName}'s True Grade Level`}
            </p>
            <h1 className="mt-1 font-serif-display text-5xl leading-[1.04] text-white sm:text-6xl">
              {secondary
                ? `${firstA} vs. ${firstB}: Who's Further Ahead?`
                : primary.archetype.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {secondary && deltaA && deltaB ? (
                <>
                  <strong className="text-white">{firstA}</strong> leads{" "}
                  {DOMAIN_META[deltaA.domain].shortLabel} (+
                  {Math.max(1, deltaA.delta)}) while{" "}
                  <strong className="text-white">{firstB}</strong> leads{" "}
                  {DOMAIN_META[deltaB.domain].shortLabel} (+
                  {Math.max(1, -deltaB.delta)}).
                </>
              ) : (
                <>
                  Spans from{" "}
                  <strong className="text-white">{lowAxis.gradeEquivalent}</strong> (
                  {lowAxis.shortLabel}) up to{" "}
                  <strong className="text-blue-300">{peakAxis.gradeEquivalent}</strong> (
                  {peakAxis.shortLabel}). {primary.archetype.summary}
                </>
              )}
            </p>
          </div>

          {/* 3-Stat RPG Metric Strip (No abstract decimal spikiness!) */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-slate-800 bg-[#0D1525] p-3.5">
              <p className="text-[11px] font-semibold text-slate-400">
                {secondary ? "Team Peak" : "Peak Level"}
              </p>
              <p className="mt-1 font-display text-base font-bold text-blue-300 sm:text-lg">
                {secondary && comparison
                  ? `${comparison.combinedCeilingScore}/100`
                  : peakAxis.gradeEquivalent}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {secondary ? "Best-of-both" : peakAxis.shortLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0D1525] p-3.5">
              <p className="text-[11px] font-semibold text-slate-400">
                Grade Span
              </p>
              <p className="mt-1 font-display text-base font-bold text-white sm:text-lg">
                {primary.gradeSpreadLabel.replace(" grade-levels wide", " yrs")}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Peak vs. floor
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0D1525] p-3.5">
              <p className="text-[11px] font-semibold text-slate-400">Mapped</p>
              <p className="mt-1 font-display text-base font-bold text-white sm:text-lg">
                {primary.responses.length} / 48
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {Math.floor(primary.durationSeconds / 60)}:
                {(primary.durationSeconds % 60).toString().padStart(2, "0")} pace
              </p>
            </div>
          </div>

          {/* TWO-ACTION SHARE BAR */}
          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={handleChallengeShare}
              className="btn-primary inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold"
            >
              {justShared ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied for Group Chat!
                </>
              ) : (
                <>
                  <Swords className="h-4 w-4" />
                  Challenge a Friend
                </>
              )}
            </button>

            <a
              href={ogImageUrl}
              download={`true-grade-level-${primary.slug}${secondary ? `-vs-${secondary.slug}` : ""}.png`}
              className="btn-secondary inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold"
            >
              <Download className="h-4 w-4" />
              Save Card Image
            </a>
          </div>

          {secondary ? (
            <div className="flex items-center gap-3">
              <Link
                href={`/r/${encodeURIComponent(primary.slug)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
                Hide Friend Overlay
              </Link>
            </div>
          ) : null}
        </div>

        {/* Right Glowing Dark RPG Radar Panel */}
        <div className="lg:col-span-6">
          <div className="glass-panel rounded-3xl p-5 shadow-2xl shadow-black/45 sm:p-6">
            <SpikyRadarChart
              primaryName={primary.displayName}
              primaryScores={primary.domainScores}
              secondaryName={secondary?.displayName}
              secondaryScores={secondary?.domainScores || null}
              selectedDomain={expandedDomain}
              onSelectDomain={handleSelectAxis}
              animateReveal={animateReveal}
              winningDomain={comparison?.aTeachesB || null}
            />
          </div>
        </div>
      </section>

      {/* CLICKABLE 4-AXIS SUB-SKILL DRAWER (Staggered Pills + 9-Min Deep Dive Bridge) */}
      <SubSkillDrawer
        result={primary}
        expandedDomain={expandedDomain}
        onToggleDomain={(d) =>
          setExpandedDomain((prev) => (prev === d ? null : d))
        }
      />

      {/* HEAD-TO-HEAD FRIEND MATRIX (When Overlay Active) */}
      {secondary && comparison ? (
        <section className="glass-panel overflow-hidden rounded-3xl border-emerald-500/25">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-emerald-500/5 px-6 py-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-emerald-400 uppercase">
                Head-to-Head Breakdown
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                {primary.displayName} vs. {secondary.displayName}
              </h2>
            </div>
            <Link
              href={`/?challenge=${encodeURIComponent(primary.slug)}`}
              className="btn-secondary rounded-xl px-4 py-2 text-xs font-semibold text-emerald-300"
            >
              Try to Beat {firstA}&apos;s Shape →
            </Link>
          </div>

          <div className="grid gap-6 p-6 md:grid-cols-12">
            <div className="space-y-4 md:col-span-8">
              {comparison.axisDeltas.map((row) => (
                <div key={row.domain} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{row.label}</span>
                    <span className="text-slate-400">
                      <strong className="text-blue-300">{row.gradeA}</strong> vs.{" "}
                      <strong className="text-emerald-300">{row.gradeB}</strong>
                      {" · "}
                      {row.leader === "tie"
                        ? "Even"
                        : row.leader === "A"
                          ? `${firstA} +${row.delta}`
                          : `${firstB} +${Math.abs(row.delta)}`}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${row.scoreA}%` }}
                      />
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{ width: `${row.scoreB}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-800 bg-[#0B1220] p-5 md:col-span-4">
              <div>
                <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                  Who Teaches Who
                </p>
                <div className="mt-3 space-y-3 text-xs leading-relaxed text-slate-300">
                  <p>
                    <strong className="text-blue-300">{firstA}</strong> leads{" "}
                    <strong className="text-white">
                      {DOMAIN_META[comparison.aTeachesB].label}
                    </strong>{" "}
                    and can coach {firstB}.
                  </p>
                  <p>
                    <strong className="text-emerald-300">{firstB}</strong> leads{" "}
                    <strong className="text-white">
                      {DOMAIN_META[comparison.bTeachesA].label}
                    </strong>{" "}
                    and can coach {firstA}.
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Drop this overlay link in your group chat to see who else joins the
                leaderboard.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* CLEAN DARK WAITLIST / TRANSFER PLAN GATE */}
      <WaitlistGate result={primary} />

      {/* COLLAPSIBLE ANSWER REVIEW */}
      {primary.responses.length > 0 ? (
        <section className="glass-panel overflow-hidden rounded-3xl">
          <button
            type="button"
            onClick={() => setShowBreakdown((v) => !v)}
            className="flex w-full items-center justify-between px-6 py-4 text-left transition hover:bg-slate-800/40"
          >
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Answer Review
              </p>
              <p className="mt-0.5 text-sm font-semibold text-white">
                Inspect all {primary.responses.length} questions, explanations &amp;
                transfer bridges
              </p>
            </div>
            {showBreakdown ? (
              <ChevronUp className="h-5 w-5 text-slate-400" />
            ) : (
              <ChevronDown className="h-5 w-5 text-slate-400" />
            )}
          </button>

          {showBreakdown ? (
            <div className="divide-y divide-slate-800/80 border-t border-slate-800/80">
              {primary.responses.map((r, idx) => (
                <div key={`${r.questionId}-${idx}`} className="p-5 sm:px-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-lg px-2 py-0.5 font-semibold ${
                          r.isCorrect ? "pill-verified" : "pill-gap"
                        }`}
                      >
                        {r.isCorrect ? "✓ Verified" : "• Micro-Gap"}
                      </span>
                      <span className="font-semibold text-white">
                        {DOMAIN_META[r.domain].shortLabel}
                      </span>
                      <span className="text-slate-400">
                        {r.gradeEquivalent} · {r.subSkill}
                      </span>
                    </div>
                    <span className="text-slate-500">
                      {(r.responseMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-100">
                    {r.prompt}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300">
                    <strong className="text-white">Answer:</strong>{" "}
                    {r.options[r.correctIndex]} — {r.explanation}
                  </p>
                  <p className="mt-1 text-xs text-emerald-300">
                    Bridge: {r.transferHook}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Floating Dark Emerald Toast */}
      {shareToast ? (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-fade-up">
          <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/40 bg-[#0F1C2E] px-4 py-3 text-sm font-medium text-emerald-200 shadow-2xl shadow-black/70">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>{shareToast}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
