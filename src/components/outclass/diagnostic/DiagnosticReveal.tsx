"use client";

import { motion, useReducedMotion } from "framer-motion";
import { subjectIds } from "@/lib/outclass/generation/schemas";
import { formatGradeEquivalent, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { subjectLabels } from "@/lib/outclass/onboarding";
import type { DiagnosticView } from "@/lib/outclass/diagnostic-contract";
import { OutclassCard } from "../ui/OutclassCard";
import { TactileLink } from "../ui/TactileButton";

const center = 116;
const radius = 87;

function point(axis: number, scale: number) {
  const angle = Math.PI * (axis / 3 - 0.5);
  return [center + Math.cos(angle) * radius * scale, center + Math.sin(angle) * radius * scale];
}

function deltaLabel(estimated: number | null, reported: number | null) {
  if (reported === null || estimated === null) return null;
  const delta = Math.floor(estimated) - reported;
  if (!delta) return "Matches starting grade";
  return `${delta > 0 ? "+" : "−"}${Math.abs(delta)} grade ${Math.abs(delta) === 1 ? "level" : "levels"}`;
}

export function DiagnosticReveal({ view, dashboard }: { view: DiagnosticView; dashboard: string }) {
  const reduced = useReducedMotion();
  const result = view.result;
  if (!result) return null;

  const points = subjectIds.map((subject, index) => {
    const grade = result.scores[subject].grade_equivalent;
    return point(index, grade === null ? 0 : 0.10 + 0.90 * grade / MAX_OUTCLASS_GRADE).join(",");
  }).join(" ");
  const estimatedSubjects = subjectIds.filter(subject => result.scores[subject].grade_equivalent !== null).length;
  const dashboardHref = `${dashboard}?progress=${encodeURIComponent(`diagnostic:${view.id}`)}`;

  return (
    <OutclassCard className="oc-account-card oc-diagnostic-results">
      <h1>Your mastery map</h1>
      <p>{estimatedSubjects} of 6 subjects mapped. These are starting estimates and will improve as you practice.</p>
      <div className="oc-diagnostic-result-layout">
        <motion.figure
          className="oc-diagnostic-radar"
          aria-label="Starting mastery constellation"
          initial={reduced ? false : { opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: reduced ? 0 : 1.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <svg viewBox="0 0 232 232" aria-hidden="true">
            {[0.25, 0.5, 0.75, 1].map(scale => (
              <polygon key={scale} points={subjectIds.map((_, index) => point(index, scale).join(",")).join(" ")}
                className="oc-diagnostic-radar-ring" />
            ))}
            {subjectIds.map((subject, index) => {
              const [x, y] = point(index, 1);
              return <line key={subject} x1={center} y1={center} x2={x} y2={y} className="oc-diagnostic-radar-ring" />;
            })}
            <polygon points={points} className="oc-diagnostic-radar-value" />
          </svg>
          <figcaption>From Reading at the top, clockwise through Writing, Math, Science, Engineering, and Arts.</figcaption>
        </motion.figure>
        <motion.dl
          className="oc-diagnostic-scores"
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 1.25 }}
        >
          {subjectIds.map(subject => {
            const grade = result.scores[subject].grade_equivalent;
            const delta = deltaLabel(grade, view.reportedGrade);
            return (
              <div key={subject}>
                <dt>{subjectLabels[subject]}</dt>
                <dd><span className="oc-nowrap">{grade === null ? "Unmapped" : formatGradeEquivalent(grade)}</span>{delta && <small>{delta}</small>}</dd>
              </div>
            );
          })}
        </motion.dl>
      </div>
      <div className="oc-diagnostic-result-foot">
        <p><strong>{Number(result.velocity.toFixed(1))}</strong> skills upgraded in the last 7 days</p>
        <TactileLink href={dashboardHref}>Continue to dashboard</TactileLink>
      </div>
    </OutclassCard>
  );
}
