"use client";

import { motion, useReducedMotion } from "framer-motion";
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
  const reduced = useReducedMotion();
  const result = view.result;
  if (!result) return null;

  const grades = Object.fromEntries(subjects.map(({ id }) => [id, result.scores[id].grade_equivalent]));
  const estimatedSubjects = subjects.filter(({ id }) => grades[id] !== null).length;
  const dashboardHref = `${dashboard}?progress=${encodeURIComponent(`diagnostic:${view.id}`)}`;

  return (
    <OutclassCard className="oc-account-card oc-diagnostic-results">
      <OttoMascot mood="celebrating" size={86} />
      <h1>Your mastery map</h1>
      <p>{estimatedSubjects} of {subjects.length} {subjects.length === 1 ? "subject" : "subjects"} mapped. These are starting estimates and will improve as you practice.</p>
      <div className="oc-diagnostic-result-layout">
        <motion.figure
          className="oc-diagnostic-radar"
          aria-label="Starting mastery constellation"
          initial={reduced ? false : { opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: reduced ? 0 : 1.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <MasteryHexChart grades={grades} subjects={subjects} showGrades={false} />
        </motion.figure>
        <motion.dl
          className="oc-diagnostic-scores"
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 1.25 }}
        >
          {subjects.map(({ id: subject, title }) => {
            const grade = result.scores[subject].grade_equivalent;
            const delta = deltaLabel(grade, view.reportedGrade);
            return (
              <div key={subject}>
                <dt>{title}</dt>
                <dd><span className="oc-nowrap">{grade === null ? "Unmapped" : formatGradeEquivalent(grade)}</span>{delta && <small>{delta}</small>}</dd>
              </div>
            );
          })}
        </motion.dl>
      </div>
      <div className="oc-diagnostic-result-foot">
        <p><strong>{Number(result.velocity.toFixed(1))}</strong> skills upgraded in the last 7 days</p>
        <OttoCompanionDrawer brandedHost={brandedHost} title="Your diagnostic results" stage="result" grades={grades}
          material={subjects.map(({ id, title }) => title + ": " + result.scores[id].correct_count + " correct from " + result.scores[id].answered_count + " answered").join(". ")} />
        <TactileLink href={dashboardHref}>Continue to dashboard</TactileLink>
      </div>
    </OutclassCard>
  );
}
