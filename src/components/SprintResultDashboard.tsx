import { ArrowRight, ChevronDown, Trophy } from "lucide-react";
import Link from "next/link";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { isAssessedSubject } from "@/lib/outclass/subjects";
import type { DashboardBridge } from "@/lib/outclass/dashboard";
import type { SprintResult } from "@/lib/sprint/contract";
import type { ResultMap } from "@/lib/sprint/result-map";
import { MasteryRadar } from "./MasteryRadar";
import { OutclassBridgeCard, saveMapHref } from "./OutclassBridgeCard";
import { SprintShareControls } from "./SprintShareControls";
import styles from "./SprintEvidence.module.css";

function practiceGuidance(summary: SprintResult["subjects"][string], answered: number) {
  if (!summary?.confidence) return null;
  if (summary.grade === null) {
    if (answered < 2) return "We need at least two answers to estimate a range. Skips don’t count.";
    return "We need a correct answer to estimate a range. Try starting with more familiar questions.";
  }
  if (summary.confidence === "preliminary") return "A fresh one-subject check can help narrow this range.";
  return "For practice, start around " + formatGradeEquivalent(summary.grade) + ".";
}

function SprintSkillBreakdown({ map, result }: { map: ResultMap; result: SprintResult }) {
  return <section className="sprint-skill-breakdown" aria-labelledby="sprint-skills-heading">
    <h2 id="sprint-skills-heading">Skills by subject</h2>
    <p>Open a subject to review your skills or start a fresh check with up to 10 questions.
      Each check creates a separate map.</p>
    <div className={`sprint-skill-list ${styles.skills}`}>
      {map.axes.map(axis => {
        const answers = result.responses.filter(answer => answer.subject === axis.id);
        const answered = answers.filter(answer => answer.correct !== null);
        const skipped = answers.length - answered.length;
        const guidance = practiceGuidance(result.subjects[axis.id], answered.length);
        return <details key={axis.id}>
          <summary>
            <span className="oc-subject-art" data-subject={axis.id} aria-hidden="true" />
            <strong>{axis.title}</strong>
            <span>{answered.length ? `${answered.filter(answer => answer.correct).length} of ${answered.length} correct` : ""}
              {skipped > 0 && `${answered.length ? " · " : ""}${skipped} skipped`}
              {!answers.length && "Not sampled"}</span>
            <ChevronDown aria-hidden="true" size={18} />
          </summary>
          {guidance && <p className={styles.guidance}>{guidance}</p>}
          {answers.length > 0 && <ul>{answers.map(answer => (
            <li key={answer.item_id}>
              <span>{answer.skillTitle}</span>
              <span className={answer.correct === true ? "text-emerald-800" : answer.correct === null ? "text-slate-600" : "text-amber-800"}>
                {answer.correct === true ? "Correct" : answer.correct === null ? "Skipped" : "Missed"}
              </span>
            </li>
          ))}</ul>}
          {isAssessedSubject(axis.id) && <Link className={styles.again} href={"/diagnostic?subject=" + axis.id}>
            Check {axis.title}{answers.length > 0 ? " again" : ""} <ArrowRight size={16} aria-hidden="true" />
          </Link>}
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
  const strongest = map.axes.find(axis => axis.id === map.signal && axis.confidence === "supported");
  const result = owned?.result;
  const skipped = result?.responses.filter(answer => answer.correct === null).length ?? 0;
  const missed = result?.responses.filter(answer => answer.correct === false).length ?? 0;
  const bridge = owned?.bridge;
  const estimated = map.axes.some(axis => axis.gradeLabel);
  const evidence = map.axes.some(axis => axis.confidence);
  const preview = bridge ? {
    strength: formatGradeEquivalent(bridge.source.grade_equivalent) + " " + (map.axes.find(axis => axis.id === bridge.source.subject_id)?.title ?? bridge.source.title),
    target: formatGradeEquivalent(bridge.target.grade_equivalent) + " " + (map.axes.find(axis => axis.id === bridge.target.subject_id)?.title ?? bridge.target.title),
    skill: bridge.target.title,
  } : null;

  return <>
    <section className="sprint-result-summary oc-card" aria-labelledby="sprint-result-title">
      <div className="sprint-result-overview">
        <p className="tgl-eyebrow">{owned ? "Check complete" : "Adaptive skill check"} · {map.sampled} {map.sampled === 1 ? "question" : "questions"}</p>
        <h1 id="sprint-result-title">{title}</h1>
        <p>{!estimated
          ? "There isn’t enough evidence to estimate a level yet. Try a one-subject check, starting with skills you know."
          : secondary ? "Compare estimates for subjects on both maps. Overlapping grade ranges can mean similar levels."
          : evidence ? "Wider ranges mean there’s more to check. The evidence labels show how much support each estimate has."
          : "These estimates reflect the skills sampled in this check."}</p>
        {!secondary && strongest?.gradeLabel && <p className="sprint-strength">
          <Trophy size={21} aria-hidden="true" /> A strength to build on · {strongest.title}
        </p>}
        {result && <dl className="sprint-counts">
          <div><dt>Correct</dt><dd>{result.correctCount}</dd></div>
          <div><dt>Missed</dt><dd>{missed}</dd></div>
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
      <OutclassBridgeCard mode="sprint" slug={owned.id} missed={missed}
        aced={owned.result.sampled > 0 && owned.result.correctCount === owned.result.sampled} preview={preview} />
      <Link href="/diagnostic" className="tgl-return">Retake the skill check <ArrowRight size={16} aria-hidden="true" /></Link>
    </> : <OutclassBridgeCard mode="public" />}
  </>;
}
