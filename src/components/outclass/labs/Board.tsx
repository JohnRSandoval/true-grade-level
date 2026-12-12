import React, { type PointerEvent, type ReactNode } from "react";
import { emptySample, stats, type Mission, type Sample } from "@/lib/outclass/labs/model";
import css from "./labs.module.css";

const accent = "var(--lab)";
const mint = "#0a886d";
const orange = "#ec7840";
const ink = "#182e59";
const range = (length: number) => Array.from({ length }, (_, i) => i);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(n)));

type BoardProps = {
  mission: Mission;
  values: number[];
  sample?: Sample;
  label: string;
  update?: (values: number[]) => void;
};

// The native sliders beside the diagram offer the same operations by keyboard.
export function Board({ mission, values, sample = emptySample, label, update }: BoardProps) {
  const [u, v] = values;
  function frame(children: ReactNode, drag?: (x: number, y: number) => number[]) {
    function move(event: PointerEvent<SVGSVGElement>) {
      if (!drag || !update) return;
      const svg = event.currentTarget;
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      update(drag(p.x, p.y));
    }
    return <svg viewBox="0 0 520 330" role="img" aria-label={label} className={css.board}
      data-drag={!!(drag && update)} fill={ink} textAnchor="middle" fontWeight="700" fontSize="18"
      {...(drag && update ? {
        onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
          if (event.button !== 0 || !event.isPrimary) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          move(event);
        },
        onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
          if (event.isPrimary && event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
        },
      } : {})}>
      {children}
    </svg>;
  }

  switch (mission.key) {
    case "fractions": {
      const { top, bottom } = mission;
      function strip(count: number, filled: number, y: number, color: string, title: string) {
        return <g transform={`translate(40 ${y})`}>
          <text textAnchor="start" y="-16">{title}</text>
          <text textAnchor="end" fontSize="26" x="440" y="-16" fill={color}>{filled}/{count}</text>
          {range(count).map(i => <rect key={i} x={i * 440 / count + 2} width={440 / count - 4}
            height="65" rx="7" stroke={color} strokeWidth="1.6" fill={i < filled ? color : "white"} />)}
        </g>;
      }
      return frame(<>
        {strip(bottom, top, 66, mint, "Target")}
        {strip(v, u, 205, accent, "Your strip")}
        <path d={`M${40 + 440 * top / bottom} 132v153`} stroke={ink} strokeDasharray="4 6" strokeWidth="2" />
        <circle cx={40 + u * 440 / v} cy="271" r="9" fill="white" stroke={accent} strokeWidth="5" />
      </>, x => [clamp((x - 40) * v / 440, 0, v), v]);
    }
    case "area": {
      const width = u * 33;
      const height = v * 33;
      return frame(<>
        <g transform="translate(128 278)">
          <rect x="0" y="-264" width="264" height="264" fill="#fff" rx="4" />
          {range(9).map(n => <path key={n} d={`M${n * 33} 0v-264M0 ${n * -33}h264`} stroke="#ccd9df" />)}
          {range(v).flatMap(y => range(u).map(x =>
            <g key={x + "-" + y} transform={`translate(${x * 33 + 16.5} ${-y * 33 - 16.5})`}>
              <rect x="-15" y="-15" width="30" height="30" rx="4" fill={accent} opacity={0.8 + 0.16 * ((x + y) % 2)} />
              <path d="M0 7V0Q-9 0 -9 -7Q0 -8 0 1Q0 -9 9 -9Q9 1 0 1" fill="#ccf9a5" stroke="#ccf9a5" strokeWidth="1.5" />
            </g>))}
          <rect x="0" y={-height} width={width} height={height} fill="none" stroke={ink} strokeWidth="3" />
          <circle cx={width} cy={-height} r="10" fill="white" stroke={accent} strokeWidth="5" />
          <text x={width / 2} y="32">{u} m</text>
          <text x="-35" y={-height / 2 + 6}>{v} m</text>
        </g>
      </>, (x, y) => [clamp((x - 128) / 33, 1, 8), clamp((278 - y) / 33, 1, 8)]);
    }
    case "slope": {
      const X = (x: number) => 260 + 26 * x;
      const Y = (y: number) => 165 - 26 * y;
      return frame(<>
        {range(17).map(i => <path key={i} stroke={i === 8 ? ink : "#d8e1f0"} strokeWidth={i === 8 ? 1.8 : 1}
          d={`M${X(i - 8)} 9v312${i >= 2 && i <= 14 ? ` M52 ${Y(i - 8)}h416` : ""}`} />)}
        {range(9).map(i => i === 4 ? null : <g key={i} fontSize="15" fill="#49618a">
          <text x={X((i - 4) * 2)} y={mission.a[0] === (i - 4) * 2 && mission.a[1] === -1 ? 156 : 184}>{(i - 4) * 2}</text>
          {i > 1 && i < 7 && <text x={mission.a[0] === -1 && mission.a[1] === 2 * (i - 4) ? 280 : 241} y={Y(2 * (i - 4)) + 5}>{2 * (i - 4)}</text>}
        </g>)}
        <text x="492" y="170">x</text><text x="244" y="22">y</text>
        <line x1={X(-8)} y1={Y(-8 * u + v)} x2={X(8)} y2={Y(8 * u + v)} stroke={accent} strokeWidth="5" />
        <circle cx={X(0)} cy={Y(v)} r="8" fill="white" stroke={accent} strokeWidth="5" />
        {[mission.a, mission.b].map(([x, y]) =>
          <g key={x} transform={`translate(${X(x)} ${Y(y)})`}>
            <circle r="10" fill={u * x + v === y ? mint : orange} stroke="white" strokeWidth="3" />
            <text x={x < 0 ? -45 : 45} y={y > 0 ? -11 : 24} paintOrder="stroke" stroke="#fff" strokeWidth="5">({x}, {y})</text>
          </g>)}
      </>, (x, y) => {
        const gridX = (x - 260) / 26;
        const gridY = (165 - y) / 26;
        return Math.abs(gridX) < 0.6 ? [u, clamp(gridY, -4, 4)] : [clamp((gridY - v) / gridX, -3, 3), v];
      });
    }
    case "equations": {
      const { boxes, extra, total } = mission;
      const offset = Math.max(-41, Math.min(41, (boxes * u + extra - total) * 8));
      function pan(x: number, y: number, contents: ReactNode, caption: string) {
        return <g transform={`translate(${x} ${y})`}>
          <path d="M-102 0H102L88 17H-88Z" fill={ink} />
          <circle cy="10" r="5" fill="#a4bade" />
          {contents}
          <text y="49" fontSize="22">{caption}</text>
        </g>;
      }
      return frame(<>
        <path d="M260 174l-40 114h80Z" fill="#9ab3de" />
        <path d="M197 288h126" stroke={ink} strokeWidth="9" strokeLinecap="round" />
        <line x1="127" y1={178 + offset} x2="393" y2={178 - offset} stroke={ink} strokeWidth="10" />
        <circle cx="260" cy="178" r="12" fill="white" stroke={ink} strokeWidth="5" />
        {pan(127, 168 + offset, <>
          {range(boxes).map(i =>
            <g key={i} transform={`translate(${(i - (boxes - 1) / 2) * 49 - (extra ? 22 : 0)} -25)`}>
              <rect x="-22" y="-22" width="44" height="44" rx="6" fill={accent} />
              <path d="M-16 -12H16" stroke="#fff" opacity=".48" strokeWidth="3" />
              <text y="11" fill="#fff">{u}</text>
            </g>)}
          {extra > 0 && <g><rect x="55" y="-36" width="38" height="34" rx="5" fill="#ffc676"/><text x="74" y="-13">{extra}</text></g>}
        </>, `${boxes}x${extra ? " + " + extra : ""}`)}
        {pan(393, 168 - offset, <>
          <circle cy="-74" r="13" stroke={ink} strokeWidth="7" fill="none" />
          <path d="M-53 -3L-40 -67H40L53 -3Z" fill={mint} />
          <text y="-25" fontSize="21" fill="white">{total} kg</text>
        </>, `${total}`)}
      </>);
    }
    case "probability": {
      const a = Math.PI / 8;
      const dx = Math.sin(a) * 122, dy = Math.cos(a) * 122;
      const angle = sample.batches * 360 - Math.max(0, sample.lastSlot) * 45;
      return frame(<>
        <g transform="translate(155 170)">
          <circle r="129" fill={ink} />
          <g className={css.wheel} style={{ transform: `rotate(${angle}deg)` }}>
            {range(8).map(i => <g key={i} transform={`rotate(${i * 45})`}>
              <path d={`M0 0 L-${dx} -${dy} A122 122 0 0 1 ${dx} -${dy}Z`} fill={i < u ? accent : "#dfe8fd"} stroke="white" strokeWidth="2" />
              {i < u ? <path d="M0 -101L5 -90L17 -88L8 -80L11 -68L0 -74L-11 -68L-8 -80L-17 -88L-5 -90Z" fill="#ffda79" />
                : <circle cy="-86" r="9" fill="#7487b7" />}
            </g>)}
          </g>
          <circle r="18" fill="white" stroke={ink} strokeWidth="7" />
          <path d="M-15 -148H15L0 -114Z" fill={orange} stroke="white" strokeWidth="2" />
        </g>
        <g textAnchor="start" transform="translate(314 72)">
          {["Expected", "Observed"].map((title, i) => {
            const value = i ? sample.trials ? sample.stars / sample.trials : null : u / 8;
            return <g key={title} transform={`translate(0 ${i * 91})`}>
              <text y="12">{title}</text>
              <rect y="26" width="180" height="16" rx="8" fill="#e0e7f4" />
              <rect y="26" width={180 * (value ?? 0)} height="16" rx="8" fill={i ? mint : accent} />
              <text y="68" fontSize="21">{value === null ? "—" : `${+(value * 100).toFixed(1)}%`}</text>
            </g>;
          })}
          <text y="211">Last spin · {sample.lastSlot < 0 ? "—" : sample.lastSlot < u ? "Star" : "Dot"}</text>
        </g>
      </>);
    }
    case "data": {
      const current = stats(values);
      return frame(<>
        {range(6).map(i => <g key={i}>
          <path d={`M58 ${263 - 46 * i}h427`} stroke="#ced9ed" />
          <text x="34" y={269 - 46 * i} fontSize="16">{2 * i}</text>
        </g>)}
        {values.map((score, i) => <g key={i} transform={`translate(${99 + i * 85} 263)`}>
          <rect x="-26" y={-score * 23} width="52" height={score * 23} rx="6" fill={accent} />
          <text y={-score * 23 - 9} paintOrder="stroke" stroke="#fff" strokeWidth="3">{score}</text>
          <text y="29">{"ABCDE"[i]}</text>
        </g>)}
        <path d={`M58 ${263 - 23 * current.mean}h427`} stroke={orange} strokeDasharray="8 4" strokeWidth="4" />
        <text x="260" y="323">In order · {current.ordered.join("   ·   ")}</text>
      </>, (x, y) => values.map((s, i) => i === clamp((x - 99) / 85, 0, 4) ? clamp((263 - y) / 23, 1, 10) : s));
    }
  }
}
