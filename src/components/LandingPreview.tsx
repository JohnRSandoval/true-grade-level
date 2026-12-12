"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DOMAIN_META, DOMAIN_ORDER, type DomainId } from "@/lib/domains";
import { SpikyRadarChart, type RadarDomainValues } from "./SpikyRadarChart";

type RadarScores = Record<DomainId, RadarDomainValues>;

export interface PreviewProfile {
  name: string;
  scores: RadarScores;
}

type Mode = "first" | "second" | "compare";

function interpolate(from: RadarScores, to: RadarScores, amount: number): RadarScores {
  return Object.fromEntries(DOMAIN_ORDER.map((domain) => [domain, {
    ...to[domain],
    score: from[domain].score + (to[domain].score - from[domain].score) * amount,
  }])) as RadarScores;
}

export function LandingPreview({ profiles }: { profiles: [PreviewProfile, PreviewProfile] }) {
  const [first, second] = profiles;
  const [mode, setMode] = useState<Mode>("first");
  const primary = mode === "second" ? second : first;
  const comparison = mode === "compare";
  const chartId = useId();
  const current = useRef(primary.scores);
  const [scores, setScores] = useState(primary.scores);

  useEffect(() => {
    const from = current.current;
    const to = primary.scores;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (from === to) return;

    let frame = 0;
    const start = performance.now();
    function update(now: number) {
      const progress = motion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 460));
      const shape = progress === 1 ? to : interpolate(from, to, 1 - Math.pow(1 - progress, 3));
      current.current = shape;
      setScores(shape);
      if (progress < 1) frame = requestAnimationFrame(update);
    }
    if (motion.matches) update(start);
    else frame = requestAnimationFrame(update);

    return () => cancelAnimationFrame(frame);
  }, [primary.scores]);

  const options: { mode: Mode; label: string }[] = [
    { mode: "first", label: first.name },
    { mode: "second", label: second.name },
    { mode: "compare", label: "Compare" },
  ];

  return (
    <figure id="example-map" className="tgl-preview">
      <figcaption>
        <h3>Example skill map</h3>
        <div role="group" aria-label="Example profiles" className="tgl-switch">
          {options.map((option) => (
            <button type="button" key={option.mode} aria-pressed={mode === option.mode} aria-controls={chartId}
              onClick={() => setMode(option.mode)}>
              {option.label}
            </button>
          ))}
        </div>
      </figcaption>

      <div id={chartId} className="tgl-preview-plot">
        <SpikyRadarChart
          primaryName={primary.name}
          primaryScores={scores}
          secondaryName={comparison ? second.name : undefined}
          secondaryScores={comparison ? second.scores : undefined}
          showLegend={false}
          morphing
        />
        <p className="sr-only" aria-live="polite">
          {comparison ? "Comparing two example profiles. " : ""}
          {(comparison ? profiles : [primary]).map((profile) =>
            `${profile.name}’s estimated grade levels. ${DOMAIN_ORDER.map((domain) =>
              `${DOMAIN_META[domain].label}, ${profile.scores[domain].caption}`).join(". ")}.`,
          ).join(" ")}
        </p>
      </div>

      <div className="tgl-preview-footer">
        {comparison ? (
          <div className="flex items-center gap-4" aria-hidden="true">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-blue-400" />{first.name}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-emerald-600" />{second.name}</span>
          </div>
        ) : <span>Sample estimates</span>}
        <Link href="/r/demo-maya?vs=demo-dev" className="group inline-flex items-center gap-1.5 rounded font-semibold text-blue-700 transition-colors hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">
          Compare maps
          <ArrowRight className="h-3.5 w-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </figure>
  );
}
