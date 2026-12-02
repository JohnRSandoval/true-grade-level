"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { SubjectGrades } from "@/lib/outclass/dashboard";
import { formatGradeEquivalent, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { masteryAxisLabel, masteryChartCenter as center, masteryChartRings as ringGrades,
  masteryPoint as point, masteryPolygon as polygon, masteryRatio } from "@/lib/outclass/mastery-chart";
import { starterSubjects, type SubjectOption } from "@/lib/outclass/subjects";
import "./mastery-hex-chart.css";

export function MasteryHexChart({
  grades, selected, onSelect, showGrades = true, subjects = starterSubjects,
}: {
  grades: SubjectGrades;
  selected?: string;
  onSelect?: (subject: string) => void;
  showGrades?: boolean;
  subjects?: readonly SubjectOption[];
}) {
  const reduce = useReducedMotion();
  const ratios = subjects.map(({ id }) => masteryRatio(grades[id]));
  const hasEvidence = ratios.some(Boolean);
  const axisCount = subjects.length;
  const showRadar = axisCount >= 3;
  const useLegend = !showRadar || axisCount > starterSubjects.length || subjects.some(subject => subject.title.length > 18);
  if (!axisCount) return <p>No subjects are available right now.</p>;
  return (
    <div className="oc-mastery-chart" data-axis-list={useLegend || undefined}>
      {showRadar && <svg viewBox="0 0 400 278" aria-hidden="true">
        {ringGrades.map(grade => <polygon key={grade} className="oc-mastery-ring"
          points={polygon(subjects.map(() => grade / MAX_OUTCLASS_GRADE))} />)}
        {subjects.map(({ id }, index) => {
          const endpoint = point(index, 1, axisCount);
          return <line key={id} className={selected === id ? "oc-mastery-axis-active" : "oc-mastery-ring"}
            x1={center.x} y1={center.y} x2={endpoint.x} y2={endpoint.y} />;
        })}
        {hasEvidence && <motion.polygon className="oc-mastery-score" initial={false}
          animate={{ points: polygon(ratios) }} transition={reduce ? { duration: 0 } : { duration: 0.45 }} />}
        {subjects.map(({ id }, index) => {
          if (grades[id] == null) return null;
          const dot = point(index, ratios[index], axisCount);
          return <motion.circle key={id} initial={false}
            animate={{ cx: dot.x, cy: dot.y, r: selected === id ? 6 : 4 }}
            transition={reduce ? { duration: 0 } : { duration: 0.28, ease: "easeOut" }}
            className={selected === id ? "oc-mastery-dot active" : "oc-mastery-dot"} />;
        })}
      </svg>}
      {subjects.map(({ id, title }, index) => {
        const grade = grades[id];
        const position = useLegend ? undefined : masteryAxisLabel(index, axisCount);
        const label = <>
          <strong>{title}</strong>
          {showGrades && <span>{grade == null ? "Unmapped" : formatGradeEquivalent(grade)}</span>}
        </>;
        return onSelect ? (
          <button key={id} className="oc-mastery-axis-button" type="button" style={position}
            aria-pressed={selected === id} onClick={() => onSelect(id)}>
            {label}
          </button>
        ) : <span key={id} className="oc-mastery-axis-label" style={position}>{label}</span>;
      })}
    </div>
  );
}
