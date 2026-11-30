"use client";

import { useState } from "react";
import type { DomainScore } from "@/lib/irt";
import { DOMAIN_ORDER, type DomainId } from "@/lib/questions";

export interface RadarDomainValues {
  score: number;
  gradeEquivalent: string;
  shortLabel: string;
  label: string;
}

interface SpikyRadarChartProps {
  primaryName: string;
  primaryScores: Record<DomainId, RadarDomainValues | DomainScore>;
  secondaryName?: string;
  secondaryScores?: Record<DomainId, RadarDomainValues | DomainScore> | null;
  selectedDomain?: DomainId | null;
  onSelectDomain?: (domain: DomainId) => void;
  animateReveal?: boolean;
  winningDomain?: DomainId | null;
  showLegend?: boolean;
}

const ANGLES: Record<DomainId, number> = {
  quantitative_math: -Math.PI / 2,
  systems_and_cs: 0,
  verbal_and_rhetoric: Math.PI / 2,
  scientific_reasoning: Math.PI,
};

const SHORT_AXIS_NAMES: Record<DomainId, string> = {
  quantitative_math: "MATH",
  systems_and_cs: "SYSTEMS",
  verbal_and_rhetoric: "VERBAL",
  scientific_reasoning: "SCIENCE",
};

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  domain: DomainId,
): { x: number; y: number } {
  const angle = ANGLES[domain];
  return {
    x: Number((cx + radius * Math.cos(angle)).toFixed(1)),
    y: Number((cy + radius * Math.sin(angle)).toFixed(1)),
  };
}

export function SpikyRadarChart({
  primaryName,
  primaryScores,
  secondaryName,
  secondaryScores = null,
  selectedDomain = null,
  onSelectDomain,
  animateReveal = false,
  winningDomain = null,
  showLegend = true,
}: SpikyRadarChartProps) {
  const [hoveredDomain, setHoveredDomain] = useState<DomainId | null>(null);

  const cx = 220;
  const cy = 180;
  const maxR = 110;

  const rings = [
    { frac: 0.42, label: "MS", delay: "0ms" },
    { frac: 0.7, label: "HS", delay: "110ms" },
    { frac: 1.0, label: "COL", delay: "220ms" },
  ];

  const primaryPoints = DOMAIN_ORDER.map((domain) => {
    const score = Math.max(12, Math.min(100, primaryScores[domain].score));
    return {
      domain,
      ...polarToCartesian(cx, cy, (score / 100) * maxR, domain),
      data: primaryScores[domain],
    };
  });

  const secondaryPoints = secondaryScores
    ? DOMAIN_ORDER.map((domain) => {
        const score = Math.max(12, Math.min(100, secondaryScores[domain].score));
        return {
          domain,
          ...polarToCartesian(cx, cy, (score / 100) * maxR, domain),
          data: secondaryScores[domain],
        };
      })
    : null;

  const primaryPolygon = primaryPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const secondaryPolygon = secondaryPoints
    ? secondaryPoints.map((p) => `${p.x},${p.y}`).join(" ")
    : null;

  const activeDomain = hoveredDomain || selectedDomain;

  return (
    <div className="relative flex flex-col items-center">
      {showLegend ? (
        <div className="mb-2 flex w-full items-center justify-between text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-blue-300">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
              {primaryName}
            </span>
            {secondaryName && secondaryScores ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                {secondaryName}
              </span>
            ) : null}
          </div>
          {onSelectDomain ? (
            <span className="text-slate-400">Tap any vertex</span>
          ) : null}
        </div>
      ) : null}

      <svg
        viewBox="0 0 440 360"
        className="mx-auto block w-full max-w-[430px] select-none"
        role="img"
        aria-label={`True Grade Level radar chart for ${primaryName}${secondaryName ? ` compared with ${secondaryName}` : ""}`}
      >
        <defs>
          <radialGradient id="cobaltRadarFill" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.16" />
          </radialGradient>
          <radialGradient id="emeraldRadarFill" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0.1" />
          </radialGradient>
          <filter id="glowBlueRadar" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Concentric grade-tier diamonds (0.0s draw outward) */}
        {rings.map((ring) => {
          const pts = DOMAIN_ORDER.map((d) => {
            const p = polarToCartesian(cx, cy, maxR * ring.frac, d);
            return `${p.x},${p.y}`;
          }).join(" ");
          return (
            <g key={ring.label}>
              <polygon
                points={pts}
                fill="none"
                stroke="rgba(148,163,184,0.18)"
                strokeWidth={1}
                strokeDasharray={ring.label === "HS" ? "4 3" : undefined}
                className={animateReveal ? "ring-reveal" : undefined}
                style={animateReveal ? { animationDelay: ring.delay } : undefined}
              />
              <text
                x={cx + 5}
                y={cy - maxR * ring.frac + 12}
                fill="#64748B"
                fontSize="9.5"
                fontWeight="600"
                className="font-display"
              >
                {ring.label}
              </text>
            </g>
          );
        })}

        {/* Crosshair axes */}
        {DOMAIN_ORDER.map((domain) => {
          const end = polarToCartesian(cx, cy, maxR, domain);
          return (
            <line
              key={`axis-${domain}`}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke="rgba(148,163,184,0.16)"
              strokeWidth={1}
            />
          );
        })}

        {/* Friend Ghost Polygon (1.0s sweep on reveal) */}
        {secondaryPolygon ? (
          <polygon
            points={secondaryPolygon}
            fill="url(#emeraldRadarFill)"
            stroke="#10B981"
            strokeWidth={2.2}
            strokeDasharray="5 3"
            className={animateReveal ? "radar-poly-reveal" : "radar-smooth"}
            style={animateReveal ? { animationDelay: "980ms" } : undefined}
          />
        ) : null}

        {/* Secondary vertices */}
        {secondaryPoints?.map((p) => (
          <circle
            key={`sec-${p.domain}`}
            cx={p.x}
            cy={p.y}
            r={4.5}
            fill="#10B981"
            stroke="#080E1A"
            strokeWidth={1.8}
            className={animateReveal ? "radar-poly-reveal" : "radar-smooth"}
            style={animateReveal ? { animationDelay: "1020ms" } : undefined}
          />
        ))}

        {/* Primary Glowing Cobalt Polygon (0.4s spring outward) */}
        <polygon
          points={primaryPolygon}
          fill="url(#cobaltRadarFill)"
          stroke="#60A5FA"
          strokeWidth={2.6}
          filter="url(#glowBlueRadar)"
          className={animateReveal ? "radar-poly-reveal" : "radar-smooth"}
          style={animateReveal ? { animationDelay: "380ms" } : undefined}
        />

        {/* Primary interactive vertices + axis labels */}
        {primaryPoints.map((p, idx) => {
          const labelPt = polarToCartesian(cx, cy, maxR + 25, p.domain);
          const isSelected = activeDomain === p.domain;
          const isWinner = Boolean(secondaryScores && winningDomain === p.domain);
          const anchor =
            idx === 1 ? "start" : idx === 3 ? "end" : "middle";
          const lx = idx === 1 ? labelPt.x - 4 : idx === 3 ? labelPt.x + 4 : labelPt.x;
          const ly =
            idx === 0 ? labelPt.y - 6 : idx === 2 ? labelPt.y + 10 : labelPt.y - 2;

          return (
            <g
              key={`pri-${p.domain}`}
              className={onSelectDomain ? "cursor-pointer transition-opacity" : undefined}
              onMouseEnter={() => setHoveredDomain(p.domain)}
              onMouseLeave={() => setHoveredDomain(null)}
              onClick={() => onSelectDomain?.(p.domain)}
            >
              {/* Winning axis spark burst on friend overlay reveal */}
              {animateReveal && isWinner ? (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={12}
                  fill="none"
                  stroke="#34D399"
                  strokeWidth={2.5}
                  className="spark-ring"
                  style={{ animationDelay: "1180ms" }}
                />
              ) : null}

              {/* Active vertex glow ring */}
              {isSelected ? (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={13}
                  fill="none"
                  stroke="#60A5FA"
                  strokeWidth={1.6}
                  opacity={0.75}
                />
              ) : null}

              {/* Hit target for thumb-friendly tapping */}
              {onSelectDomain ? (
                <circle cx={p.x} cy={p.y} r={18} fill="transparent" />
              ) : null}

              <circle
                cx={p.x}
                cy={p.y}
                r={isSelected ? 7.5 : 5.5}
                fill="#3B82F6"
                stroke="#080E1A"
                strokeWidth={2}
                className={animateReveal ? "radar-poly-reveal" : "radar-smooth"}
                style={animateReveal ? { animationDelay: "460ms" } : undefined}
              />

              <text
                x={lx}
                y={ly}
                textAnchor={anchor}
                fill={isSelected ? "#93C5FD" : "#E2E8F0"}
                fontSize="11"
                fontWeight="700"
                className="font-display"
              >
                {SHORT_AXIS_NAMES[p.domain]}
              </text>
              <text
                x={lx}
                y={ly + 14}
                textAnchor={anchor}
                fill="#60A5FA"
                fontSize="10.5"
                fontWeight="600"
              >
                {p.data.gradeEquivalent}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
