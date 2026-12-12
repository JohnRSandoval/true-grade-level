"use client";

import { formatGradeEquivalent } from "@/lib/outclass/grades";
import type { DiagnosticView } from "@/lib/outclass/diagnostic-contract";
import type { SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassSubjectId } from "@/lib/outclass/types";
import { MasteryHexChart } from "../MasteryHexChart";
import { OutclassCard } from "../ui/OutclassCard";
import { TactileLink } from "../ui/TactileButton";
import { DiagnosticNext, resultPicks, resultSummary } from "./DiagnosticNext";
import { ActiveTime } from "./ActiveTime";

import { OttoMascot } from "../otto/OttoMascot";
import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";

function deltaLabel(estimated: number | null, reported: number | null) {
  if (reported === null || estimated === null) return null;
  const delta = Math.floor(estimated) - reported;
  if (!delta) return "Matches starting grade";
  return `${delta > 0 ? "+" : "−"}${Math.abs(delta)} grade ${Math.abs(delta) === 1 ? "level" : "levels"}`;
}

export function DiagnosticReveal({ view, dashboard, subjects, brandedHost }: {
  brandedHost: boolean;
  view: DiagnosticView; dashboard: string; subjects: readonly SubjectOption<OutclassSubjectId>[];
}) {
  const result = view.result;
  if (!result) return null;

  const grades = Object.fromEntries(subjects.map(({ id }) => [id, result.scores[id].grade_equivalent]));
  const picks = resultPicks(result, subjects);
  const next = picks.length ? <DiagnosticNext picks={picks} result={result} brandedHost={brandedHost} /> : null;
  const estimatedSubjects = subjects.filter(({ id }) => grades[id] !== null).length;
  const dashboardHref = `${dashboard}?progress=${encodeURIComponent(`diagnostic:${view.id}`)}`;

  if (subjects.length === 1) {
    const { id, title } = subjects[0];
    const score = result.scores[id];
    const grade = score.grade_equivalent;
    const band = score.grade_range && [...new Set(score.grade_range.map(formatGradeEquivalent))].join(" to ");
    const topics = score.sampled_strands;
    const total = score.available_strands;
    const skills = score.sampled_skills;
    const skipped = score.observed_count - score.answered_count;
    const confidence = score.confidence === "supported" ? "Supported estimate"
      : score.confidence === "developing" ? "Developing estimate" : "Early estimate";
    const map = dashboard + "?" + new URLSearchParams({ tab: "map", subject: id, progress: "diagnostic:" + view.id });
    return <OutclassCard className="oc-account-card oc-subject-result">
      <header>
        <OttoMascot mood={grade === null ? "encouraging" : "celebrating"} size={78} />
        <div><small>Assessment complete · <ActiveTime elapsedMs={view.elapsedMs} /></small><h1>Your {title} results</h1></div>
      </header>
      <section className="oc-subject-estimate" aria-label="Grade estimate">
        <small>{grade === null ? "No estimate yet" : confidence}</small>
        <strong>{grade === null ? "More answers needed" : formatGradeEquivalent(grade)}</strong>
        {grade !== null && band && <div>Estimated range · {band}</div>}
      </section>
      <dl className="oc-subject-measures">
        <div><dt>Answered</dt><dd>{score.answered_count}</dd></div>
        <div><dt>Correct</dt><dd>{score.correct_count}</dd></div>
        <div><dt>{skills === undefined ? "Skipped" : "Skills checked"}</dt><dd>{skills ?? skipped}</dd></div>
      </dl>
      {topics !== undefined && !!total && <section className="oc-subject-coverage">
        <h2>Topic coverage</h2>
        <span>{topics} of {total} checked</span>
        <progress className="oc-progress" max={total} value={topics} aria-label={title + " topics checked"} />
      </section>}
      <p>{grade === null ? "Answer a few questions on your skill map to find a starting point."
        : topics !== undefined && total && topics < total ? "Open the map to explore the remaining topics. Untested skills stay open until you try them."
          : "Your starting estimate can change as you practice. Open the map to find your next skill."}
        {skipped > 0 && <> {skipped} {skipped === 1 ? "skipped question was" : "skipped questions were"} left out of your score.</>}
      </p>
      {next}
      <div className="oc-diagnostic-result-foot">
        {!next && <OttoCompanionDrawer brandedHost={brandedHost} title={title + " assessment"} stage="result" grades={grades}
          material={resultSummary(title, score)} />}
        <TactileLink variant={next ? "secondary" : "primary"} href={map}>Explore {title} skills</TactileLink>
      </div>
    </OutclassCard>;
  }

  return (
    <OutclassCard className="oc-account-card oc-diagnostic-results">
      <OttoMascot mood="celebrating" size={86} />
      <h1>Your skill map</h1>
      <ActiveTime elapsedMs={view.elapsedMs} />
      <p>{estimatedSubjects} of {subjects.length} {subjects.length === 1 ? "subject" : "subjects"} mapped. These starting estimates update as you practice.</p>
      <div className="oc-diagnostic-result-layout">
        <figure className="oc-diagnostic-radar" aria-label="Starting subject levels">
          <MasteryHexChart grades={grades} subjects={subjects} showGrades={false} />
        </figure>
        <dl className="oc-diagnostic-scores">
          {subjects.map(({ id: subject, title }) => {
            const score = result.scores[subject];
            const grade = score.grade_equivalent;
            const range = score.grade_range?.map(n => formatGradeEquivalent(n).replaceAll(" ", "\u00a0"));
            const band = range && [...new Set(range)].join(" to ");
            const delta = deltaLabel(grade, view.reportedGrade);
            return (
              <div key={subject}>
                <dt>{title}</dt>
                <dd><span className="oc-nowrap">{grade === null ? "Not assessed" : formatGradeEquivalent(grade)}</span>{grade !== null && score.confidence && band
                  ? <><small>{score.confidence === "preliminary" ? "Early estimate" : score.confidence === "supported" ? "Supported estimate" : "Developing estimate"} · {band}</small>
                    {!!score.available_strands && <small>{score.sampled_strands ?? 0} of {score.available_strands} topics checked</small>}</>
                  : delta && <small>{delta}</small>}</dd>
              </div>
            );
          })}
        </dl>
      </div>
      {next}
      <div className="oc-diagnostic-result-foot">
        <p><strong>{Number(result.velocity.toFixed(1))}</strong> skills upgraded in the last 7 days</p>
        {!next && <OttoCompanionDrawer brandedHost={brandedHost} title="Your assessment results" stage="result" grades={grades}
          material={subjects.map(({ id, title }) => title + ": " + result.scores[id].correct_count + " correct from " + result.scores[id].answered_count + " answered").join(". ")} />}
        <TactileLink variant={next ? "secondary" : "primary"} href={dashboardHref}>Continue to dashboard</TactileLink>
      </div>
    </OutclassCard>
  );
}
