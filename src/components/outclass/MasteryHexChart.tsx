"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { SubjectGrades } from "@/lib/outclass/dashboard";
import { subjectIds } from "@/lib/outclass/generation/schemas";
import { formatGradeEquivalent, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { masteryAxisLabels as axisLabels, masteryChartCenter as center, masteryChartRings as ringGrades,
  masteryPoint as point, masteryPolygon as polygon, masteryRatio } from "@/lib/outclass/mastery-chart";
import { subjectLabels } from "@/lib/outclass/onboarding";
import type { OutclassSubjectId } from "@/lib/outclass/types";
import "./mastery-hex-chart.css";

export function MasteryHexChart({
  grades, selected, onSelect, showGrades = true,
}: {
  grades: SubjectGrades;
  selected?: OutclassSubjectId;
  onSelect?: (subject: OutclassSubjectId) => void;
  showGrades?: boolean;
}) {
  const reduce = useReducedMotion();
  const ratios = subjectIds.map(subject => masteryRatio(grades[subject]));
  const hasEvidence = ratios.some(Boolean);
  return (
    <div className="oc-mastery-chart">
      <svg viewBox="0 0 400 278" aria-hidden="true">
        {ringGrades.map(grade => <polygon key={grade} className="oc-mastery-ring"
          points={polygon(Array.from({ length: 6 }, () => grade / MAX_OUTCLASS_GRADE))} />)}
        {subjectIds.map((subject, index) => {
          const endpoint = point(index, 1);
          return <line key={subject} className={selected === subject ? "oc-mastery-axis-active" : "oc-mastery-ring"}
            x1={center.x} y1={center.y} x2={endpoint.x} y2={endpoint.y} />;
        })}
        {hasEvidence && <motion.polygon className="oc-mastery-score" initial={false}
          animate={{ points: polygon(ratios) }} transition={reduce ? { duration: 0 } : { duration: 0.45 }} />}
        {subjectIds.map((subject, index) => {
          if (grades[subject] === null) return null;
          const dot = point(index, ratios[index]);
          return <motion.circle key={subject} initial={false}
            animate={{ cx: dot.x, cy: dot.y, r: selected === subject ? 6 : 4 }}
            transition={reduce ? { duration: 0 } : { duration: 0.28, ease: "easeOut" }}
            className={selected === subject ? "oc-mastery-dot active" : "oc-mastery-dot"} />;
        })}
      </svg>
      {subjectIds.map((subject, index) => {
        const label = <>
          <strong>{subjectLabels[subject]}</strong>
          {showGrades && <span>{grades[subject] === null ? "Unmapped" : formatGradeEquivalent(grades[subject])}</span>}
        </>;
        return onSelect ? (
          <button key={subject} className="oc-mastery-axis-button" type="button" style={axisLabels[index]}
            aria-pressed={selected === subject} onClick={() => onSelect(subject)}>
            {label}
          </button>
        ) : <span key={subject} className="oc-mastery-axis-label" style={axisLabels[index]}>{label}</span>;
      })}
    </div>
  );
}
