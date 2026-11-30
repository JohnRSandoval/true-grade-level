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
    <figure id="example-map" className="landing-enter landing-enter-preview relative min-w-0 scroll-mt-24 overflow-hidden rounded-[1.25rem] border border-[#2a3a50] bg-[#121f31] text-slate-100 shadow-[0_18px_44px_-30px_rgba(18,31,49,0.85)] [color-scheme:dark]">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-[#2a394e] px-4 py-4 sm:px-6 sm:py-5">
        <h2 className="font-display text-lg font-semibold text-white">Example skill map</h2>
        <div role="group" aria-label="Example profiles" className="inline-flex max-w-full rounded-[0.55rem] bg-[#0d1726] p-0.5">
          {options.map((option) => (
            <button type="button" key={option.mode} aria-pressed={mode === option.mode} aria-controls={chartId}
              onClick={() => setMode(option.mode)}
              className="min-h-9 rounded-md px-2.5 text-xs font-semibold text-slate-300 transition-colors hover:text-white focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 aria-pressed:bg-[#304765] aria-pressed:text-white sm:px-3.5 sm:text-sm">
              {option.label}
            </button>
          ))}
        </div>
      </figcaption>

      <div id={chartId} className="px-2 pt-2 sm:px-5 sm:pt-2.5">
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

      <div className="flex min-h-[4rem] flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-[#2a394e] px-4 py-3 text-xs text-slate-300 sm:px-6 sm:text-sm">
        {comparison ? (
          <div className="flex items-center gap-4" aria-hidden="true">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-blue-400" />{first.name}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-emerald-400" />{second.name}</span>
          </div>
        ) : <span>Illustrative grade estimates</span>}
        <Link href="/r/demo-maya?vs=demo-dev" className="group inline-flex items-center gap-1.5 rounded font-semibold text-blue-200 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">
          Open full comparison
          <ArrowRight className="h-3.5 w-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </figure>
  );
}
