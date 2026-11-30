"use client";

import { useEffect, useRef, useState } from "react";
import { DOMAIN_ORDER, type DomainId } from "@/lib/questions";
import { SpikyRadarChart, type RadarDomainValues } from "./SpikyRadarChart";

interface ShowcaseArchetype {
  title: string;
  subtitle: string;
  scores: Record<DomainId, number>;
  grades: Record<DomainId, string>;
}

const PREVIEW_ARCHETYPES: ShowcaseArchetype[] = [
  {
    title: "The Systems Hacker",
    subtitle: "10th Grader · +4 Yrs Ahead in Systems",
    scores: {
      quantitative_math: 82,
      systems_and_cs: 94,
      verbal_and_rhetoric: 48,
      scientific_reasoning: 74,
    },
    grades: {
      quantitative_math: "College Yr 1",
      systems_and_cs: "College Yr 2",
      verbal_and_rhetoric: "Grade 8",
      scientific_reasoning: "Grade 11–12",
    },
  },
  {
    title: "The Quant Sprinter",
    subtitle: "9th Grader · +5 Yrs Ahead in Math",
    scores: {
      quantitative_math: 95,
      systems_and_cs: 68,
      verbal_and_rhetoric: 54,
      scientific_reasoning: 84,
    },
    grades: {
      quantitative_math: "College Yr 2–3",
      systems_and_cs: "Grade 11–12",
      verbal_and_rhetoric: "Grade 9–10",
      scientific_reasoning: "College Yr 1",
    },
  },
  {
    title: "The Sharp Rhetorician",
    subtitle: "11th Grader · +3 Yrs Ahead in Verbal",
    scores: {
      quantitative_math: 58,
      systems_and_cs: 46,
      verbal_and_rhetoric: 93,
      scientific_reasoning: 82,
    },
    grades: {
      quantitative_math: "Grade 9–10",
      systems_and_cs: "Grade 8",
      verbal_and_rhetoric: "College Yr 2",
      scientific_reasoning: "College Yr 1",
    },
  },
];

const LABELS: Record<DomainId, { label: string; shortLabel: string }> = {
  quantitative_math: { label: "Quantitative Math", shortLabel: "Quant Math" },
  systems_and_cs: { label: "Systems & CS", shortLabel: "Systems & CS" },
  verbal_and_rhetoric: { label: "Verbal & Rhetoric", shortLabel: "Verbal" },
  scientific_reasoning: {
    label: "Scientific & Pattern Reasoning",
    shortLabel: "Scientific",
  },
};

export function LandingPreview() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [displayScores, setDisplayScores] = useState<Record<DomainId, number>>(
    PREVIEW_ARCHETYPES[0].scores,
  );
  const currentRef = useRef<Record<DomainId, number>>(
    PREVIEW_ARCHETYPES[0].scores,
  );

  // Auto-cycle every 3 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % PREVIEW_ARCHETYPES.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  // Smooth 60fps spring-eased morph between shapes
  useEffect(() => {
    const from = { ...currentRef.current };
    const to = PREVIEW_ARCHETYPES[activeIdx].scores;
    const startTime = performance.now();
    const duration = 620;
    let rafId = 0;

    function tick(now: number) {
      const t = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const next = {} as Record<DomainId, number>;
      for (const d of DOMAIN_ORDER) {
        next[d] = from[d] + (to[d] - from[d]) * eased;
      }
      currentRef.current = next;
      setDisplayScores(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeIdx]);

  const arch = PREVIEW_ARCHETYPES[activeIdx];
  const chartScores = {} as Record<DomainId, RadarDomainValues>;
  for (const d of DOMAIN_ORDER) {
    chartScores[d] = {
      score: displayScores[d],
      gradeEquivalent: arch.grades[d],
      label: LABELS[d].label,
      shortLabel: LABELS[d].shortLabel,
    };
  }

  return (
    <div className="glass-panel relative overflow-hidden rounded-3xl p-5 shadow-2xl shadow-black/45 sm:p-7">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-base font-bold text-white transition-all">
            {arch.title}
          </div>
          <div className="text-xs font-medium text-emerald-400">
            {arch.subtitle}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {PREVIEW_ARCHETYPES.map((item, idx) => (
            <button
              key={item.title}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Preview ${item.title}`}
              className={`h-2.5 rounded-full transition-all ${
                idx === activeIdx
                  ? "w-7 bg-blue-500"
                  : "w-2.5 bg-slate-700 hover:bg-slate-500"
              }`}
            />
          ))}
        </div>
      </div>

      <SpikyRadarChart
        primaryName={arch.title}
        primaryScores={chartScores}
        showLegend={false}
      />

      <div className="mt-2 flex items-center justify-between border-t border-slate-800/90 pt-3 text-xs text-slate-400">
        <span>Live Skill DNA preview</span>
        <span className="font-medium text-blue-400">MS → HS → College</span>
      </div>
    </div>
  );
}
