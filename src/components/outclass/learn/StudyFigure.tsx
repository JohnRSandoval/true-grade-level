"use client";

import { useState } from "react";
import type { StudyExhibit } from "@/lib/outclass/study-exhibits";
import "./study-figure.css";

export function StudyFigure({ exhibit }: { exhibit: StudyExhibit }) {
  const [selected, setSelected] = useState(0);
  const { points, kind } = exhibit;
  const active = points[selected] ?? points[0];
  const graph = kind === "line" || kind === "bars";
  const max = Math.max(1, ...points.map(p => p.value));
  const x = (i: number) => 30 + 280 * (i + 0.5) / points.length;
  const y = (v: number) => 88 - v / max * 65;
  return <figure className="oc-study-figure">
    <figcaption>{exhibit.title}</figcaption>
    <svg viewBox="0 0 340 106" aria-hidden="true">
      {graph && <g stroke="#BFCADE" fill="none"><path d="M28 20V88H316 M28 23H316" strokeDasharray="3 3" />
        <text x="23" y="27" textAnchor="end" fill="#475467" stroke="none" fontSize="11">{max}</text>
        <text x="22" y="90" textAnchor="end" fill="#475467" stroke="none" fontSize="11">0</text></g>}
      {kind === "line" && <polyline points={points.map((p,i) => x(i)+","+y(p.value)).join(" ")} fill="none" stroke="#5748B7" strokeWidth="3" />}
      {points.map((p, i) => {
        const cx = x(i), cy = kind === "composition" ? [53,35,76,53][i % 4] : 54;
        const radius = kind === "palette" ? 24 : 7 + 5 * p.value;
        const color = p.color ?? (i === selected ? "#215F74" : "#8174C7");
        return <g key={p.label} onClick={() => setSelected(i)} style={{cursor:"pointer"}}>
          {kind === "line" ? <circle cx={cx} cy={y(p.value)} r={i === selected ? 6 : 4} fill={color} /> :
            kind === "bars" ? <rect x={cx-12} y={y(p.value)} width="24" height={88-y(p.value)} rx="3" fill={color} /> :
            p.shape === "triangle" ? <polygon points={cx+","+(cy-radius)+" "+(cx+radius)+","+(cy+radius)+" "+(cx-radius)+","+(cy+radius)} fill={color} /> :
            kind === "palette" || p.shape === "square" ? <rect x={cx-radius} y={cy-radius} width={2*radius} height={2*radius} rx="3" fill={color} /> :
            <circle cx={cx} cy={cy} r={radius} fill={color} />}
          <rect x={cx-20} y="10" width="40" height="87" fill="transparent" />
        </g>;
      })}
    </svg>
    <div className="oc-figure-keys" aria-label="Explore the figure">{points.map((p,i) =>
      <button key={p.label} type="button" aria-pressed={i === selected} onClick={() => setSelected(i)}>{p.label}</button>)}</div>
    <output aria-live="polite">{active.label} · {active.shape && active.shape + " · "}{active.value} {exhibit.axis}</output>
  </figure>;
}
