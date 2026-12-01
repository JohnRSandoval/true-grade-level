"use client";

import { ArrowRight } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { playOutclassSound } from "@/lib/outclass/sound";
import { OutclassCard } from "./ui/OutclassCard";
import { ProgressBar } from "./ui/ProgressBar";
import { SpringIn } from "./ui/motion";

const subjects = [
  { name: "Reading", rank: 82, skill: "Following clues in a story", x: 50, y: 7, target: "Science", gap: "Evaluating evidence", lesson: "Use the same clue-checking habits to decide which observations support a scientific claim." },
  { name: "Writing", rank: 56, skill: "Making an argument", x: 82, y: 28.5, target: "Reading", gap: "Recognizing persuasive choices", lesson: "Read a columnist’s opening the way you revise your own: which words make the central claim sound convincing?" },
  { name: "Math", rank: 87, skill: "Comparing ratios", x: 82, y: 71.5, target: "Arts", gap: "Mixing paint colors", lesson: "Keep the ratio of two pigments constant as you scale up a batch of paint. Predict the color before you mix it." },
  { name: "Science", rank: 38, skill: "Designing a fair test", x: 50, y: 93, target: "Engineering", gap: "Testing a prototype", lesson: "Change one part of a paper bridge at a time so you can tell which change made it hold more weight." },
  { name: "Engineering", rank: 68, skill: "Breaking a system into parts", x: 18, y: 71.5, target: "Writing", gap: "Structuring an essay", lesson: "Plan an essay the way you plan a build. Give each paragraph one job and check how the pieces fit together." },
  { name: "Arts", rank: 48, skill: "Framing a composition", x: 18, y: 28.5, target: "Math", gap: "Understanding proportions", lesson: "Compare the size of objects in a sketch to see how relative scale affects perspective." },
] as const;

function point(index: number, scale: number) {
  const angle = index * Math.PI / 3 - Math.PI / 2;
  return { x: 225 + Math.cos(angle) * 102 * scale, y: 155 + Math.sin(angle) * 102 * scale };
}

function polygon(scales: readonly number[]) {
  return scales.map((scale, index) => {
    const { x, y } = point(index, scale);
    return `${x},${y}`;
  }).join(" ");
}

export function MasteryPreview() {
  const [selected, setSelected] = useState(0);
  const subject = subjects[selected];

  return (
    <OutclassCard id="mastery" className="oc-preview">
      <div className="oc-preview-heading">
        <h2>Mastery constellation</h2>
        <span>Sample profile</span>
      </div>
      <div className="oc-chart">
        <svg viewBox="0 0 450 310" aria-hidden="true">
          {[0.25, 0.5, 0.75, 1].map((scale) => (
            <polygon key={scale} className="oc-chart-grid" points={polygon(Array<number>(6).fill(scale))} />
          ))}
          {subjects.map(({ name }, index) => {
            const outer = point(index, 1);
            return <line className="oc-chart-grid" key={name} x1={225} y1={155} x2={outer.x} y2={outer.y} />;
          })}
          <polygon className="oc-chart-shape" points={polygon(subjects.map(({ rank }) => rank / 100))} />
          {subjects.map(({ name, rank }, index) => {
            const position = point(index, rank / 100);
            return (
              <circle
                key={name}
                className={index === selected ? "oc-chart-point oc-chart-point--selected" : "oc-chart-point"}
                cx={position.x}
                cy={position.y}
                r={index === selected ? 6 : 4}
              />
            );
          })}
        </svg>
        {subjects.map(({ name, x, y }, index) => (
          <button
            key={name}
            className="oc-chart-axis"
            type="button"
            style={{ "--axis-x": `${x}%`, "--axis-y": `${y}%` } as CSSProperties}
            aria-pressed={index === selected}
            onClick={() => {
              setSelected(index);
              void playOutclassSound("tap");
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="oc-bridge" aria-live="polite">
        <SpringIn key={subject.name}>
          <div className="oc-bridge-meter">
            <span>{subject.name} mastery</span>
            <strong>{subject.rank}%</strong>
          </div>
          <ProgressBar label={`Sample ${subject.name} mastery`} value={subject.rank} />
          <h3>Strength-to-gap bridge</h3>
          <div className="oc-bridge-pair">
            <div>
              <span>{subject.name} strength</span>
              <strong>{subject.skill}</strong>
            </div>
            <ArrowRight aria-hidden="true" size={19} />
            <div>
              <span>{subject.target} next step</span>
              <strong>{subject.gap}</strong>
            </div>
          </div>
          <p>{subject.lesson}</p>
        </SpringIn>
      </div>
    </OutclassCard>
  );
}
