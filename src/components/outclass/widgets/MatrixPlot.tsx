"use client";

import React, { useId, type KeyboardEvent, type PointerEvent } from "react";
import styles from "./MatrixPlot.module.css";

type Vector = readonly [number, number];
type Props = {
  input: Vector;
  point: Vector;
  onChange: (point: [number, number]) => void;
  extent: number;
  label: string;
  disabled?: boolean;
};

const center = 180;
const radius = 148;
const blue = "#2159d9";
const purple = "#8136c1";
const pair = ([x, y]: Vector) => `(${x}, ${y})`;

function VectorArrow({ vector: [x, y], unit, moving }: { vector: Vector; unit: number; moving?: boolean }) {
  const length = unit * Math.hypot(x, y);
  if (!length) return null;
  const angle = Math.atan2(-y, x) * 180 / Math.PI;
  const color = moving ? purple : blue;
  const tip = Math.max(0, length - (moving ? 8 : 3));
  const head = Math.min(tip * .48, moving ? 13 : 15);
  return <g transform={`translate(${center} ${center}) rotate(${angle})`}>
    <path d={`M0 0H${tip - head / 2}`} stroke={color} strokeWidth={moving ? 3.5 : 5.5}
      strokeDasharray={moving ? "7 5" : undefined} strokeLinecap="round" />
    <path d={`M${tip} 0l-${head} -${head * .55}v${head * 1.1}Z`} fill={color} />
  </g>;
}

export function MatrixPlot({ input, point, onChange, extent, label, disabled = false }: Props) {
  const hint = useId();
  const limit = Number.isFinite(extent) ? Math.max(1, Math.ceil(extent)) : 1;
  const unit = radius / limit;
  const within = (n: number) => Number.isFinite(n) ? Math.max(-limit, Math.min(limit, n)) : 0;
  const start: Vector = [within(input[0]), within(input[1])];
  const current: Vector = [within(point[0]), within(point[1])];
  const X = (x: number) => center + x * unit;
  const Y = (y: number) => center - y * unit;
  const x = X(current[0]), y = Y(current[1]);
  const same = start[0] === current[0] && start[1] === current[1];
  // Keep zero legible even when one of the vectors crosses the lower left.
  const [sx, sy] = [[-1, -1], [1, -1], [-1, 1], [1, 1]].find(([horizontal, vertical]) =>
    ![start, current].some(([a, b]) => a * horizontal > 0 && b * vertical > 0)) ?? [-1, -1];
  const gridStep = [1, 2, 5, 10].find(size => size * 16 >= limit) ?? Math.ceil(limit / 16);
  const labelStep = Math.ceil(limit / (5 * gridStep)) * gridStep;
  const grid: number[] = [0];
  const ticks: number[] = [-limit, limit];
  for (let i = gridStep; i < limit; i += gridStep) grid.push(i, -i);
  for (let i = labelStep; i < limit && (limit - i) * unit >= 23; i += labelStep) ticks.push(i, -i);

  function place(a: number, b: number, explicit = false) {
    if (disabled) return;
    const next: [number, number] = [Math.round(within(a)) || 0, Math.round(within(b)) || 0];
    // A deliberate tap at the initial origin can itself select an answer.
    if (explicit || next[0] !== point[0] || next[1] !== point[1]) onChange(next);
  }

  function drag(event: PointerEvent<SVGSVGElement>) {
    const transform = event.currentTarget.getScreenCTM();
    if (!transform) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    place((p.x - center) / unit, (center - p.y) / unit, event.type === "pointerdown");
  }

  function keyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const [a, b] = current;
    switch (event.key) {
      case "ArrowUp": place(a, b + 1); break;
      case "ArrowDown": place(a, b - 1); break;
      case "ArrowLeft": place(a - 1, b); break;
      case "ArrowRight": place(a + 1, b); break;
      default: return;
    }
    event.preventDefault();
  }

  return <figure className={styles.plot}>
    <svg viewBox="0 0 360 360" className={styles.graph} aria-disabled={disabled}
      role={disabled ? "img" : "group"} tabIndex={disabled ? undefined : 0}
      aria-label={`Coordinate plane, −${limit} to ${limit} on both axes. Input ${pair(start)}. ${label} ${pair(current)}.`}
      aria-describedby={disabled ? undefined : hint}
      aria-keyshortcuts={disabled ? undefined : "ArrowUp ArrowDown ArrowLeft ArrowRight"}
      onKeyDown={keyDown}
      onPointerDown={event => {
        if (disabled || !event.isPrimary || event.button !== 0) return;
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag(event);
      }}
      onPointerMove={event => {
        if (!disabled && event.currentTarget.hasPointerCapture(event.pointerId)) drag(event);
      }}>
      <rect x="32" y="32" width="296" height="296" rx="3" fill="#f9fbff" stroke="#c6d5ed" />
      {grid.map(i => <path key={i} d={`M${X(i)} 32v296M32 ${Y(i)}h296`} stroke="#dbe5f4" />)}
      <path d="M24 180H339M180 336V21" stroke="#516688" strokeWidth="1.8" />
      <path d="M343 180l-9-5v10ZM180 17l-5 9h10Z" fill="#516688" />
      <g fill="#1e375c" fontSize="16" fontWeight="700" textAnchor="middle">
        <text x="350" y="185">x</text><text x="180" y="13">y</text>
      </g>
      <g fill="#405674" textAnchor="middle" fontWeight="600" fontSize="14">
        {ticks.map(i => <g key={i}>
          <path d={`M${X(i)} 176v8M176 ${Y(i)}h8`} stroke="#516688" strokeWidth="1.5" />
          <text x={X(i)} y="349">{i}</text>
          <text x="15" y={Y(i) + 5} fontSize={Math.abs(i) >= 100 ? 11 : 14}>{i}</text>
        </g>)}
        <text x={center + sx * 15} y={center - sy * 16 + 5} stroke="white" strokeWidth="4" paintOrder="stroke">0</text>
      </g>
      <path d={`M180 ${y}H${x}V180`} fill="none" stroke={purple} strokeWidth="1.4" strokeDasharray="3 4" opacity=".56" />
      <VectorArrow vector={start} unit={unit} />
      <VectorArrow vector={current} unit={unit} moving />
      <circle cx="180" cy="180" r="4.5" stroke="#fff" strokeWidth="1.5" fill="#172c4f" />
      <circle cx={X(start[0])} cy={Y(start[1])} r="5" fill={blue} stroke="white" strokeWidth="2" />
      <g transform={`translate(${x} ${y})`}>
        <circle r="14" fill={purple} opacity=".13" />
        <circle r="8" stroke={purple} strokeWidth="3.5" fill="white" />
        <circle r={same ? 4.5 : 3} fill={same ? blue : purple} />
      </g>
    </svg>
    <figcaption>
      <div className={styles.legend}>
        <span>Input <b>{pair(start)}</b></span>
        <span aria-live="polite" aria-atomic="true">{label} <b>{pair(current)}</b></span>
      </div>
      {!disabled && <p id={hint}>Tap the grid, drag the purple point or use the arrow keys.</p>}
    </figcaption>
  </figure>;
}
