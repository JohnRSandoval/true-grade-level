import { ArrowRight, ChevronDown, Trophy } from "lucide-react";
import Link from "next/link";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import type { DashboardBridge } from "@/lib/outclass/dashboard";
import type { SprintResult } from "@/lib/sprint/contract";
import type { ResultMap } from "@/lib/sprint/result-map";
import { MasteryRadar } from "./MasteryRadar";
import { OutclassBridgeCard, saveMapHref } from "./OutclassBridgeCard";
import { SprintShareControls } from "./SprintShareControls";

function SprintSkillBreakdown({ map, result }: { map: ResultMap; result: SprintResult }) {
  return <section className="sprint-skill-breakdown" aria-labelledby="sprint-skills-heading">
    <h2 id="sprint-skills-heading">Skills by subject</h2>
    <p>Open a subject to see how you did on each skill.</p>
    <div className="sprint-skill-list">
      {map.axes.map(axis => {
        const answers = result.responses.filter(answer => answer.subject === axis.id);
        if (!answers.length) return null;
        return <details key={axis.id}>
          <summary>
            <span className="oc-subject-art" data-subject={axis.id} aria-hidden="true" />
            <strong>{axis.title}</strong>
            <span>{answers.filter(answer => answer.correct === true).length} of {answers.length} correct</span>
            <ChevronDown aria-hidden="true" size={18} />
          </summary>
          <ul>{answers.map(answer => (
            <li key={answer.item_id}>
              <span>{answer.skillTitle}</span>
              <span className={answer.correct === true ? "text-emerald-800" : answer.correct === null ? "text-slate-600" : "text-amber-800"}>
                {answer.correct === true ? "Correct" : answer.correct === null ? "Skipped" : "Missed"}
              </span>
            </li>
          ))}</ul>
        </details>;
      })}
    </div>
  </section>;
}

export function SprintResultDashboard({ map, secondary, owned }: {
  map: ResultMap;
  secondary: ResultMap | null;
  owned?: { id: string; shareToken: string | null; result: SprintResult; bridge: DashboardBridge | null };
}) {
  const name = owned ? "Your map" : map.demoName ? map.demoName + "’s map" : "Shared map";
  const title = secondary ? "Compare skill maps" : owned ? "Your skill map" : "Shared skill map";
  const strongest = map.axes.find(axis => axis.id === map.signal);
  const result = owned?.result;
  const skipped = result?.responses.filter(answer => answer.correct === null).length ?? 0;
  const bridge = owned?.bridge;
  const estimated = map.axes.some(axis => axis.gradeLabel);
  const preview = bridge ? {
    strength: formatGradeEquivalent(bridge.source.grade_equivalent) + " " + (map.axes.find(axis => axis.id === bridge.source.subject_id)?.title ?? bridge.source.title),
    target: formatGradeEquivalent(bridge.target.grade_equivalent) + " " + (map.axes.find(axis => axis.id === bridge.target.subject_id)?.title ?? bridge.target.title),
    skill: bridge.target.title,
  } : null;

  return <>
    <section className="sprint-result-summary oc-card" aria-labelledby="sprint-result-title">
      <div className="sprint-result-overview">
        <p className="tgl-eyebrow">{owned ? "Check complete" : "3-minute skill check"} · {map.sampled} {map.sampled === 1 ? "question" : "questions"}</p>
        <h1 id="sprint-result-title">{title}</h1>
        <p>{!estimated
          ? "There aren’t enough answers to estimate a grade level yet. Try the check again when you’re ready."
          : secondary ? "Compare the subjects you both tried. Points farther from the center show a higher estimate."
          : "Each level is an estimate based on a few questions. Points farther from the center show a higher level."}</p>
        {strongest?.gradeLabel && <p className="sprint-strength">
          <Trophy size={21} aria-hidden="true" /> Strongest subject · {strongest.title}
        </p>}
        {result && <dl className="sprint-counts">
          <div><dt>Correct</dt><dd>{result.correctCount}</dd></div>
          <div><dt>Missed</dt><dd>{result.missedCount}</dd></div>
          <div><dt>Skipped</dt><dd>{skipped}</dd></div>
        </dl>}
        {owned ? <Link href={saveMapHref(owned.id)} className="oc-button oc-button--primary">
          Save my map in Outclass <ArrowRight size={17} aria-hidden="true" />
        </Link> : <Link href={"/diagnostic?" + new URLSearchParams({ challenge: map.token })} className="oc-button oc-button--primary mt-6">
          Take the check and compare <ArrowRight size={17} aria-hidden="true" />
        </Link>}
      </div>
      <MasteryRadar primary={map} secondary={secondary} primaryName={name} />
      <SprintShareControls attemptId={owned?.id} token={owned ? owned.shareToken : map.token} versus={secondary?.token} />
    </section>
    {owned ? <>
      <SprintSkillBreakdown map={map} result={owned.result} />
      <OutclassBridgeCard mode="sprint" slug={owned.id} missed={owned.result.missedCount}
        aced={owned.result.sampled > 0 && owned.result.correctCount === owned.result.sampled} preview={preview} />
      <Link href="/diagnostic" className="tgl-return">Retake the 3-minute check <ArrowRight size={16} aria-hidden="true" /></Link>
    </> : <OutclassBridgeCard mode="public" />}
  </>;
}
