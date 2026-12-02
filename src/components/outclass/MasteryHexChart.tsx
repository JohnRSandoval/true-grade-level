"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { SubjectGrades } from "@/lib/outclass/dashboard";
import { subjectIds } from "@/lib/outclass/generation/schemas";
import { formatGradeEquivalent, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { subjectLabels } from "@/lib/outclass/onboarding";
import type { OutclassSubjectId } from "@/lib/outclass/types";

const center = { x: 200, y: 139 };
const axisLabels = [
  { top: "7%", left: "50%" }, { top: "28%", left: "81%" }, { top: "72%", left: "81%" },
  { top: "93%", left: "50%" }, { top: "72%", left: "19%" }, { top: "28%", left: "19%" },
] as const;

function point(axis: number, ratio: number) {
  const angle = axis * Math.PI / 3 - Math.PI / 2;
  return { x: center.x + Math.cos(angle) * 95 * ratio, y: center.y + Math.sin(angle) * 95 * ratio };
}

function polygon(ratios: number[]) {
  return ratios.map((ratio, axis) => {
    const { x, y } = point(axis, ratio);
    return `${x},${y}`;
  }).join(" ");
}

const ringGrades = [5, 8, 12, 18];

export function MasteryHexChart({
  grades, selected, onSelect,
}: {
  grades: SubjectGrades;
  selected: OutclassSubjectId;
  onSelect: (subject: OutclassSubjectId) => void;
}) {
  const reduce = useReducedMotion();
  const ratios = subjectIds.map(subject => grades[subject] === null ? 0 : Math.max(0.06, grades[subject] / MAX_OUTCLASS_GRADE));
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
          return <motion.circle key={subject} r={selected === subject ? 6 : 4} initial={false}
            animate={{ cx: dot.x, cy: dot.y }} transition={reduce ? { duration: 0 } : { duration: 0.45 }}
            className={selected === subject ? "oc-mastery-dot active" : "oc-mastery-dot"} />;
        })}
      </svg>
      {subjectIds.map((subject, index) => (
        <button key={subject} className="oc-mastery-axis-button" type="button" style={axisLabels[index]}
          aria-pressed={selected === subject} onClick={() => onSelect(subject)}>
          <strong>{subjectLabels[subject]}</strong>
          <span>{grades[subject] === null ? "Unmapped" : formatGradeEquivalent(grades[subject])}</span>
        </button>
      ))}
    </div>
  );
}
