"use client";

import { ArrowRight } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { MasteryHexChart } from "../MasteryHexChart";

const profiles = [
  { id: "coder", title: "10th-grade coder", grades: { reading: 10, writing: 8, math: 12, science: 10, engineering: 14, arts: 8 },
    strength: "Loop over an array", gap: "Reason with conditional probability",
    context: "Filter a list down to the outcomes that meet a condition. Count only within that smaller group." },
  { id: "homeschool", title: "Homeschool learner", grades: { reading: 7, writing: 5, math: 9, science: 9, engineering: 6, arts: 7 },
    strength: "Design a fair test", gap: "Support a written claim",
    context: "Cite the results of a science experiment to support a claim in writing." },
  { id: "builder", title: "Self-taught builder", grades: { reading: 12, writing: 11, math: 13, science: 12, engineering: 16, arts: 10 },
    strength: "Trace changes in a system", gap: "Understand rates of change",
    context: "Read a slope by tracking how much a system’s output changes when you adjust one input." },
] as const;

export function LandingConstellation() {
  const [active, setActive] = useState(0);
  const profile = profiles[active];

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const slots = profiles.length;
    const next = ({
      ArrowRight: (index + 1) % slots,
      ArrowLeft: (index + slots - 1) % slots,
      Home: 0,
      End: slots - 1,
    } as Record<string, number>)[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    document.getElementById("persona-tab-" + profiles[next].id)?.focus();
  }

  return (
    <section id="mastery" className="oc-landing-constellation" aria-labelledby="constellation-title">
      <div className="oc-constellation-heading">
        <h2 id="constellation-title">Sample skill map</h2>
      </div>
      <div className="oc-constellation-tabs" role="tablist" aria-label="Sample learner">
        {profiles.map(({ id, title }, index) => (
          <button key={id} type="button" role="tab" id={"persona-tab-" + id} aria-controls="persona-constellation"
            aria-selected={index === active} tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)} onKeyDown={event => moveTab(event, index)}>{title}</button>
        ))}
      </div>
      <div id="persona-constellation" role="tabpanel" aria-labelledby={"persona-tab-" + profile.id}>
        <MasteryHexChart grades={profile.grades} />
        <div className="oc-constellation-bridge">
          <div><span>Current strength</span><strong>{profile.strength}</strong></div>
          <ArrowRight size={17} aria-hidden="true" />
          <div><span>Next skill</span><strong>{profile.gap}</strong></div>
          <p>{profile.context}</p>
        </div>
      </div>
    </section>
  );
}
