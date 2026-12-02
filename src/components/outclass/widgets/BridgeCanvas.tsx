import { useId } from "react";
import type { LessonWidget } from "@/lib/outclass/generation/schemas";
import "./visual-bridge.css";

type Simulation = Extract<LessonWidget, { visualType: string }>;
type Visual = Extract<LessonWidget, { kind: "visual_bridge" }>;

function formatted(value: number) {
  return Number(value.toFixed(2)).toString();
}

function rgb(hex: string) {
  return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
}

function linear(channel: number) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function pigmentReading(hexA: string, hexB: string, shareB: number) {
  const second = rgb(hexB);
  // An optical-density approximation preserves the endpoints while modeling a subtractive mix.
  const mix = rgb(hexA).map((channel, index) => {
    if (shareB === 0) return channel;
    if (shareB === 1) return second[index];
    return Math.max(0, (channel + 0.0001) ** (1 - shareB) * (second[index] + 0.0001) ** shareB - 0.0001);
  });
  const [r, g, b] = mix;
  const max = Math.max(...mix);
  const min = Math.min(...mix);
  const delta = max - min;
  const hue = delta === 0 ? 0 : max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  const relativeLuminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  return {
    fill: "rgb(" + mix.map(channel => Math.round(channel * 255)).join(", ") + ")",
    hue: delta < 0.001 ? "Neutral" : Math.round((hue * 60 + 360) % 360) % 360 + "°",
    saturation: Math.round(max === 0 ? 0 : delta / max * 100) + "%",
    value: Math.round(max * 100) + "%",
    contrast: (1.05 / (relativeLuminance + 0.05)).toFixed(2) + ":1",
  };
}

function Readings({ values }: { values: Record<string, string> }) {
  return <dl className="oc-simulation-readings">
    {Object.entries(values).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
  </dl>;
}

function PigmentMixer({ widget, value }: {
  widget: Extract<Simulation, { visualType: "pigment_mixer" }>;
  value: number;
}) {
  const [first, second] = widget.pigments;
  const mix = pigmentReading(first.hex, second.hex, value / 100);
  return (
    <>
      <svg className="oc-lesson-canvas oc-simulation-art" viewBox="0 0 360 161" role="img"
        aria-label={formatted(100 - value) + "% " + first.label + " and " + formatted(value) + "% " + second.label}>
        <text x="20" y="24">{first.label}</text>
        <text x="340" y="24" textAnchor="end">{second.label}</text>
        <rect x="20" y="34" width="320" height="15" rx="3" fill={second.hex} />
        <rect x="20" y="34" width={(100 - value) / 100 * 320} height="15" rx="3" fill={first.hex} />
        <text x="20" y="67">{formatted(100 - value)}%</text>
        <text x="340" y="67" textAnchor="end">{formatted(value)}%</text>
        <rect x="20" y="82" width="320" height="58" rx="5" fill={mix.fill} stroke="#68839f" />
        <rect x="306" y="93" width="22" height="22" rx="3" fill="#ffffff" />
        <text x="20" y="154">Simulated pigment mix</text>
      </svg>
      <Readings values={{ Hue: mix.hue, Saturation: mix.saturation, Value: mix.value, "Contrast vs. white": mix.contrast }} />
    </>
  );
}

const horizontalTicks = [-6, -4, -2, 0, 2, 4, 6];
const verticalTicks = [-4, -2, 0, 2, 4];
const x = (value: number) => 180 + 18 * value;
const y = (value: number) => 104 - 18 * value;

function CoordinatePlot({ widget, value }: {
  widget: Extract<Simulation, { visualType: "coordinate_plot" }>;
  value: number;
}) {
  const clip = useId();
  const { fixed, model, target } = widget;
  function curve(parameter: number) {
    if (model === "area") return `M${x(0)} ${y(0)} V${y(fixed)} H${x(parameter)} V${y(0)}Z`;
    if (model === "slope") return `M${x(-6)} ${y(-6 * parameter + fixed)} L${x(6)} ${y(6 * parameter + fixed)}`;
    return Array.from({ length: 61 }, (_, index) => {
      const input = -6 + index * 0.2;
      return (index === 0 ? "M" : " L") + x(input) + " " + y(0.22 * (input - parameter) ** 2 + fixed);
    }).join("");
  }
  const reading = model === "area" ? "Area " + formatted(value * fixed) + " square units"
    : model === "slope" ? "Slope " + formatted(value)
      : "Vertex (" + formatted(value) + ", " + formatted(fixed) + ")";
  return (
    <>
      <svg className="oc-lesson-canvas oc-simulation-art" viewBox="0 0 360 207" role="img" aria-label={reading}>
        <defs><clipPath id={clip}><rect x="72" y="32" width="216" height="144" /></clipPath></defs>
        {horizontalTicks.map(tick => (
          <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1="32" y2="176" className="oc-lesson-gridline" />
            <text x={x(tick)} y="193" textAnchor="middle">{tick}</text>
          </g>
        ))}
        {verticalTicks.map(tick => (
          <g key={tick}>
            <line x1="72" x2="288" y1={y(tick)} y2={y(tick)} className="oc-lesson-gridline" />
            <text x="63" y={y(tick) + 4} textAnchor="end">{tick}</text>
          </g>
        ))}
        <path className="oc-simulation-axis" d="M72 104H288M180 32V176" />
        <text x="302" y="108">x</text><text x="180" y="22" textAnchor="middle">y</text>
        <g clipPath={`url(#${clip})`}>
          <path className="oc-lesson-graph" d={curve(value)} fillOpacity={model === "area" ? 0.24 : 0}
            style={model === "area" ? { fill: "#7ac3ff" } : undefined} />
          <path className="oc-simulation-target" d={curve(target)} />
        </g>
      </svg>
      <Readings values={{ Current: reading, "Dashed target": widget.slider.label + " " + formatted(target) }} />
    </>
  );
}

function SystemFlow({ widget, value }: {
  widget: Extract<Simulation, { visualType: "system_flow" }>;
  value: number;
}) {
  const { model, fixed, target, slider } = widget;
  if (model === "wave") {
    const points = Array.from({ length: 161 }, (_, index) => {
      const seconds = index / 160;
      return (index === 0 ? "M" : "L") + (32 + seconds * 296) + " " + (68 - Math.sin(seconds * value * Math.PI * 2) * 3.7 * fixed);
    }).join(" ");
    const reading = formatted(value) + " cycles per second";
    return <>
      <svg className="oc-lesson-canvas oc-simulation-art" viewBox="0 0 360 142" role="img" aria-label={reading}>
        <path className="oc-lesson-gridline" d="M32 12V111H328M32 68H328M106 12V111M180 12V111M254 12V111M328 12V111" />
        <path className="oc-lesson-graph" d={points} />
        <text x="32" y="132">0 s</text><text x="328" y="132" textAnchor="end">1 s</text>
      </svg>
      <Readings values={{ Frequency: reading, "Target frequency": formatted(target) + " Hz" }} />
    </>;
  }
  if (model === "force") {
    const acceleration = formatted(value / fixed) + " m/s²";
    const length = value / slider.max * 204;
    return <>
      <svg className="oc-lesson-canvas oc-simulation-art" viewBox="0 0 360 148" role="img"
        aria-label={formatted(value) + " newtons on " + formatted(fixed) + " kilograms produce " + acceleration}>
        <path className="oc-lesson-gridline" d="M25 120H335" />
        <rect x="32" y="62" width="66" height="44" rx="4" fill="#294d71" stroke="#8bc8fc" />
        <circle cx="47" cy="110" r="6" fill="#8bc8fc" /><circle cx="82" cy="110" r="6" fill="#8bc8fc" />
        <text x="65" y="89" textAnchor="middle">{formatted(fixed)} kg</text>
        {length > 0 && <path className="oc-lesson-graph"
          d={`M114 83H${114 + length}l-7 -5m7 5l-7 5`} />}
        <text x="32" y="31">Net force {formatted(value)} N</text>
      </svg>
      <Readings values={{ Acceleration: acceleration, "Target force": formatted(target) + " N" }} />
    </>;
  }
  const completed = Math.min(value, fixed);
  const waiting = Math.max(0, value - fixed);
  const capacityX = 106 + 228 * fixed / Math.max(slider.max, fixed);
  return <>
    <svg className="oc-lesson-canvas oc-simulation-art" viewBox="0 0 360 152" role="img"
      aria-label={formatted(completed) + " requests completed per second and " + formatted(waiting) + " added to the queue"}>
      {[["Incoming", value, "#9ab8db"], ["Completed", completed, "#75d6ba"], ["Queued", waiting, "#f3ba63"]].map(([label, rate, color], index) => (
        <g key={label}>
          <text x="16" y={35 + 35 * index}>{label}</text>
          <rect x="106" y={21 + 35 * index} width="228" height="19" rx="3" fill="#1c3048" />
          <rect x="106" y={21 + 35 * index} width={228 * Number(rate) / Math.max(slider.max, fixed)}
            height="19" rx="3" fill={String(color)} />
        </g>
      ))}
      <path className="oc-simulation-target" d={`M${capacityX} 15V113`} />
      <text x="16" y="137">Dashed line shows processing capacity</text>
    </svg>
    <Readings values={{ "Completed / s": formatted(completed), "Queued / s": formatted(waiting), "Target arrival / s": formatted(target) }} />
  </>;
}

export function BridgeCanvas({ widget, value, position }: { widget: Visual; value: number; position: number }) {
  if (!("visualType" in widget)) return null;
  switch (widget.visualType) {
    case "pigment_mixer": return <PigmentMixer widget={widget} value={value} />;
    case "coordinate_plot": return <CoordinatePlot widget={widget} value={value} />;
    case "system_flow": return <SystemFlow widget={widget} value={value} />;
    case "evidence_board":
      return <ol className="oc-simulation-sequence" aria-label="Evidence sequence">
        {widget.labels.map((label, index) => <li key={index} aria-current={index === position ? "step" : undefined}>
          <span>{index + 1}</span> {label}
        </li>)}
      </ol>;
  }
}
