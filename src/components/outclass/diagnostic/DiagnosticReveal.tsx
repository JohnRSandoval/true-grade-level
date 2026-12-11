"use client";

import { formatGradeEquivalent } from "@/lib/outclass/grades";
import type { DiagnosticView } from "@/lib/outclass/diagnostic-contract";
import type { SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassSubjectId } from "@/lib/outclass/types";
import { MasteryHexChart } from "../MasteryHexChart";
import { OutclassCard } from "../ui/OutclassCard";
import { TactileLink } from "../ui/TactileButton";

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
  const estimatedSubjects = subjects.filter(({ id }) => grades[id] !== null).length;
  const dashboardHref = `${dashboard}?progress=${encodeURIComponent(`diagnostic:${view.id}`)}`;

  return (
    <OutclassCard className="oc-account-card oc-diagnostic-results">
      <OttoMascot mood="celebrating" size={86} />
      <h1>Your skill map</h1>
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
      <div className="oc-diagnostic-result-foot">
        <p><strong>{Number(result.velocity.toFixed(1))}</strong> skills upgraded in the last 7 days</p>
        <OttoCompanionDrawer brandedHost={brandedHost} title="Your assessment results" stage="result" grades={grades}
          material={subjects.map(({ id, title }) => title + ": " + result.scores[id].correct_count + " correct from " + result.scores[id].answered_count + " answered").join(". ")} />
        <TactileLink href={dashboardHref}>Continue to dashboard</TactileLink>
      </div>
    </OutclassCard>
  );
}
