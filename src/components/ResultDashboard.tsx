"use client";

import Link from "next/link";
import { useState } from "react";
import { DOMAIN_META, DOMAIN_ORDER, type DomainId } from "@/lib/domains";
import type { resultEvidence } from "@/lib/pilot-diagnostic";
import type { AnswerReview } from "@/lib/pilot-report";
import type { LessonProgress, PublicSkillMap } from "@/lib/pilot-types";
import { legacyResultMap, type ResultMap } from "@/lib/sprint/result-map";
import { AnswerReportPanel } from "./AnswerReportPanel";
import { DemoMapControls } from "./DemoMapControls";
import { PilotMapControls } from "./PilotMapControls";
import { MasteryRadar } from "./MasteryRadar";
import { OutclassBridgeCard } from "./OutclassBridgeCard";
import { SprintShareControls } from "./SprintShareControls";
import { SpikyRadarChart, type RadarDomainValues, type RadarSeries } from "./SpikyRadarChart";
import { SubSkillDrawer, type SkillSelection } from "./SubSkillDrawer";

type Evidence = ReturnType<typeof resultEvidence>;

function radarValues(map: PublicSkillMap, evidence?: Evidence) {
  return Object.fromEntries(DOMAIN_ORDER.map((domain) => {
    const row = evidence?.find((entry) => entry.domain === domain);
    return [domain, {
      score: map.scores[domain],
      caption: row?.estimatedGrade ?? undefined,
    }];
  })) as Record<(typeof DOMAIN_ORDER)[number], RadarDomainValues>;
}

interface Props {
  map: PublicSkillMap;
  secondary?: PublicSkillMap | null;
  mixed?: ResultMap | null;
  exampleEvidence?: Evidence;
  secondaryExampleEvidence?: Evidence;
  owned?: {
    id: string;
    shareToken: string | null;
    recognized?: boolean;
    evidence: Evidence;
    answerReview: AnswerReview | null;
    correctCount: number;
    lesson?: LessonProgress;
    canDeepDive: boolean;
  };
}

export function ResultDashboard({ map, secondary, mixed, exampleEvidence, secondaryExampleEvidence, owned }: Props) {
  const [selection, setSelection] = useState<SkillSelection | null>(null);
  const [selectedSeries, setSelectedSeries] = useState<RadarSeries>("primary");
  const name = owned ? "Your map" : map.demoName || "Shared map";
  const secondaryName = secondary?.demoName || "Friend’s map";
  const title = (secondary || mixed) && !owned ? "Compare skill maps" : owned ? "Your skill map" : "Shared skill map";
  const totalSkills = owned?.evidence.reduce((total, subject) => total + subject.skills.length, 0) ?? map.sampled;
  const deepDivePath = owned?.canDeepDive ? `/diagnostic?mode=deep&resume=${owned.id}` : null;
  const promoteDeepDive = owned?.canDeepDive && map.sampled === 12 && owned.correctCount >= 10;
  const primaryEvidence = owned?.evidence ?? exampleEvidence;
  const comparingExamples = Boolean(exampleEvidence && secondaryExampleEvidence);
  const viewingSecondary = comparingExamples && selectedSeries === "secondary";
  const evidence = viewingSecondary ? secondaryExampleEvidence : primaryEvidence;
  const versus = mixed?.token ?? secondary?.token;

  function selectFromChart(domain: DomainId, series: RadarSeries) {
    const nextSeries = comparingExamples ? series : "primary";
    setSelection((current) => current?.domain === domain && selectedSeries === nextSeries ? null : { domain });
    setSelectedSeries(nextSeries);
  }

  function selectProfile(series: RadarSeries) {
    if (series === selectedSeries) return;
    setSelectedSeries(series);
    setSelection((current) => current ? { domain: current.domain } : null);
  }

  return (
    <>
      <section className="rounded-3xl border border-slate-800 bg-[#101929] p-5 sm:px-8 sm:py-6">
        <div className="grid items-center gap-4 md:grid-cols-[0.88fr_1.12fr]">
          <div>
            <p className="text-sm font-semibold text-blue-300">
              {owned ? `${map.sampled} of ${totalSkills} skills sampled` : map.demoName ? "Example profile" : `${map.sampled} questions sampled`}
            </p>
            <h1 className="mt-2 font-serif-display text-4xl text-white sm:text-5xl">{title}</h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-300">
              {owned
                ? "See your estimated grade level in each subject and which skills contributed to it."
                : "The shape is an early estimate from the answered questions."}
            </p>
            {!owned && map.signal && (
              <p className="mt-3 text-sm font-semibold text-emerald-200">
                Strongest signal in {DOMAIN_META[map.signal].label}
              </p>
            )}
            {owned && (
              <a href="#share-map" className="mt-4 inline-flex text-sm font-semibold text-sky-300 hover:text-sky-100">
                Share or save your map
              </a>
            )}
            {owned && deepDivePath && promoteDeepDive && (
              <div className="mt-5 border-t border-slate-700 pt-4">
                <p className="max-w-sm text-sm leading-relaxed text-slate-200">
                  You got {owned.correctCount} of {map.sampled} right. See how far you can go across all {totalSkills} skills.
                </p>
                <Link href={deepDivePath} className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
                  Start the Deep Dive
                </Link>
                <p className="mt-2 text-xs text-slate-400">{totalSkills - map.sampled} new questions · about 9 minutes</p>
              </div>
            )}
            {!owned && (
              <Link href={`/diagnostic?challenge=${encodeURIComponent(map.token)}`}
                className="btn-primary mt-5 inline-flex rounded-xl px-4 py-2.5 text-sm font-semibold">
                Take the check and compare
              </Link>
            )}
            {exampleEvidence && <DemoMapControls token={map.token} versus={versus} />}
            {!owned && !exampleEvidence && <div className="mt-4">
              <SprintShareControls token={map.token} versus={versus} />
            </div>}
          </div>
          {mixed ? <MasteryRadar primary={legacyResultMap(map, Object.fromEntries(
            primaryEvidence?.map(row => [row.domain, row.estimatedGrade]) ?? []
          ))} secondary={mixed} primaryName={name} /> : <SpikyRadarChart primaryName={name} primaryScores={radarValues(map, primaryEvidence)}
            secondaryName={secondary ? secondaryName : undefined}
            secondaryScores={secondary ? radarValues(secondary, secondaryExampleEvidence) : null} animateReveal={Boolean(owned)}
            selectedDomain={selection?.domain} selectedSeries={selectedSeries}
            onSelectDomain={primaryEvidence ? selectFromChart : undefined}
            showLegend={Boolean(secondary || primaryEvidence)} />}
        </div>
      </section>

      {owned && <AnswerReportPanel id={owned.id} review={owned.answerReview} missedCount={map.sampled - owned.correctCount} />}
      {comparingExamples && (
        <div role="group" aria-label="Example learner skill breakdown" className="mt-6 flex flex-wrap gap-2 text-sm">
          {(["primary", "secondary"] as const).map((series) => (
            <button key={series} type="button" aria-pressed={selectedSeries === series}
              onClick={() => selectProfile(series)}
              className={`rounded-lg border border-slate-700 px-3 py-2 font-semibold text-slate-300 hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${series === "primary"
                ? "aria-pressed:border-blue-400/60 aria-pressed:text-blue-200"
                : "aria-pressed:border-emerald-400/60 aria-pressed:text-emerald-200"}`}>
              {series === "primary" ? name : secondaryName}’s skills
            </button>
          ))}
        </div>
      )}
      {evidence && (
        <SubSkillDrawer evidence={evidence} lesson={owned?.lesson} strongest={viewingSecondary ? secondary?.signal ?? null : map.signal}
          profileName={exampleEvidence ? viewingSecondary ? secondaryName : name : undefined}
          reviewAvailable={!owned || Boolean(owned.answerReview)}
          selection={selection} onSelect={setSelection} />
      )}

      {owned ? <OutclassBridgeCard mode="legacy" slug={owned.id} /> : <OutclassBridgeCard mode="public" />}

      {owned && (
        <>
          <section className="mt-8 rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-5 sm:p-7" aria-labelledby="array-lesson">
            <p className="text-sm font-medium text-emerald-300">Systems → Math · about 4 minutes</p>
            <h2 id="array-lesson" className="mt-2 font-serif-display text-3xl text-white">Turn array offsets into linear equations</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              {owned.lesson?.followUp
                ? owned.lesson.followUp.correct
                  ? "Your follow-up answer was correct. Your map now includes evidence that you applied the same idea in a new context."
                  : "You tried the follow-up in a new context. Review the answer to see where another practice problem could help."
                : owned.lesson?.practice
                  ? "Practice complete. Return here for a fresh problem 24 hours after your practice answer."
                  : "Start with a quick check, work through a memory layout, and try the same idea with a fresh problem tomorrow."}
            </p>
            <Link href={`/r/${owned.id}/lesson`}
              className="mt-4 inline-flex rounded-xl bg-emerald-300 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-200">
              {owned.lesson?.followUp ? "Review lesson and check" : owned.lesson?.starting ? "Continue the lesson" : "Start the lesson"}
            </Link>
          </section>
          <section id="share-map" aria-label="Share or save your map" className="scroll-mt-20">
            <PilotMapControls id={owned.id} initialToken={owned.shareToken} initialRecognized={owned.recognized} versus={versus} />
          </section>
          <div className="mt-8 flex flex-wrap gap-5 text-sm font-semibold">
            {deepDivePath && !promoteDeepDive && (
              <Link href={deepDivePath} className="text-blue-300 hover:text-blue-200">
                Continue with 36 new questions
              </Link>
            )}
            <Link href="/diagnostic" className="text-slate-300 hover:text-white">Retake the 3-minute check</Link>
          </div>
        </>
      )}
    </>
  );
}
