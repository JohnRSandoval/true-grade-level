import Link from "next/link";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import type { DashboardBridge } from "@/lib/outclass/dashboard";
import type { SprintResult } from "@/lib/sprint/contract";
import type { ResultMap } from "@/lib/sprint/result-map";
import { MasteryRadar } from "./MasteryRadar";
import { OutclassBridgeCard } from "./OutclassBridgeCard";
import { SprintShareControls } from "./SprintShareControls";

function SprintSkillBreakdown({ map, result }: { map: ResultMap; result: SprintResult }) {
  return <section className="sprint-skill-breakdown" aria-labelledby="sprint-skills-heading">
    <h2 id="sprint-skills-heading">Skills you sampled</h2>
    <div className="sprint-skill-list">
      {map.axes.map(axis => {
        const answers = result.responses.filter(answer => answer.subject === axis.id);
        if (!answers.length) return null;
        return <details key={axis.id}>
          <summary><span>{axis.title}</span><span>{answers.filter(answer => answer.correct === true).length} of {answers.length} correct</span></summary>
          <ul>{answers.map(answer => (
            <li key={answer.item_id}>
              <span>{answer.skillTitle}</span>
              <span className={answer.correct === true ? "text-emerald-200" : "text-slate-400"}>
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
  const title = secondary ? "Compare skill maps" : owned ? "Your mastery map" : "Shared mastery map";
  const strongest = map.axes.find(axis => axis.id === map.signal);
  const result = owned?.result;
  const skipped = result?.responses.filter(answer => answer.correct === null).length ?? 0;
  const bridge = owned?.bridge;
  const preview = bridge ? {
    strength: formatGradeEquivalent(bridge.source.grade_equivalent) + " " + (map.axes.find(axis => axis.id === bridge.source.subject_id)?.title ?? bridge.source.title),
    target: formatGradeEquivalent(bridge.target.grade_equivalent) + " " + (map.axes.find(axis => axis.id === bridge.target.subject_id)?.title ?? bridge.target.title),
    skill: bridge.target.title,
  } : null;

  return <>
    <section className="sprint-result-summary" aria-labelledby="sprint-result-title">
      <div className="sprint-result-overview">
        <p className="sprint-result-count">{map.sampled} {map.sampled === 1 ? "question" : "questions"} sampled
          {result && <> · {result.correctCount} correct</>}{skipped > 0 && <> · {skipped} skipped</>}</p>
        <h1 id="sprint-result-title">{title}</h1>
        <p>{owned ? "Your starting grade estimates by subject." : "An early skill map from the free 3-minute check."}</p>
        {strongest && <p>Strongest signal in <strong>{strongest.title}</strong></p>}
        <SprintShareControls attemptId={owned?.id} token={owned ? owned.shareToken : map.token} versus={secondary?.token} />
        {!owned && <Link href={"/diagnostic?" + new URLSearchParams({ challenge: map.token })} className="sprint-result-button btn-primary">
          Take the check and compare
        </Link>}
      </div>
      <MasteryRadar primary={map} secondary={secondary} primaryName={name} />
    </section>
    {owned ? <>
      <SprintSkillBreakdown map={map} result={owned.result} />
      <OutclassBridgeCard mode="sprint" slug={owned.id} missed={owned.result.missedCount}
        aced={owned.result.sampled > 0 && owned.result.correctCount === owned.result.sampled} preview={preview} />
      <Link href="/diagnostic" className="sprint-result-retake">Retake the 3-minute check</Link>
    </> : <OutclassBridgeCard mode="public" />}
  </>;
}
