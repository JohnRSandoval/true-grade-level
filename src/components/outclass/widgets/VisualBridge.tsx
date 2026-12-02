"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { VisualPair } from "@/lib/outclass/lessons/checks";
import type { LessonStep } from "@/lib/outclass/lessons/contract";
import { TactileButton } from "../ui/TactileButton";

type Step = Extract<LessonStep, { kind: "visual_bridge" }>;
type Drag = { id: number; x: number; y: number };

function graphPath(label: string, value: number, min: number, max: number, progress: number) {
  if (/slope|coefficient/i.test(label)) {
    const height = value / Math.max(1, Math.abs(min), Math.abs(max)) * 47;
    return "M18 " + (70 + height) + " L222 " + (70 - height);
  }
  if (/intercept/i.test(label)) {
    const height = 110 - progress * 75;
    return "M18 " + (height + 12) + " L222 " + (height - 12);
  }
  if (/vertex/i.test(label)) {
    const vertex = 55 + progress * 130;
    const start = 105 - Math.pow((18 - vertex) / 24, 2);
    const end = 105 - Math.pow((222 - vertex) / 24, 2);
    const middle = 105 - Math.pow((120 - vertex) / 24, 2);
    return "M18 " + start + " Q120 " + (2 * middle - (start + end) / 2) + " 222 " + end;
  }
  if (/frequency|wave|oscillat/i.test(label)) {
    const cycles = Math.min(8, Math.abs(value));
    const points = Array.from({ length: 81 }, (_, index) => {
      const t = index / 80;
      return (18 + t * 204) + " " + (70 - Math.sin(t * cycles * 2 * Math.PI) * 34);
    });
    return "M" + points.join(" L");
  }
  if (/force|speed|distance/i.test(label)) {
    return "M18 110 L" + (32 + progress * 177) + " " + (101 - progress * 71);
  }
  if (/contrast|color|balance|composition/i.test(label)) return null;
  return "M18 70 L" + (18 + progress * 204) + " 70";
}

function BridgeCanvas({ step, value }: { step: Step; value: number }) {
  const { slider, title, instructions } = step.widget;
  const progress = Math.max(0, Math.min(1, (value - slider.min) / (slider.max - slider.min)));
  const label = /paint|pigment|hue|color/i.test(slider.label + " " + title) ? "color " + slider.label : slider.label;
  const ratio = /paint|pigment/i.test(label)
    ? (instructions + " " + step.concept).match(/(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)/)
    : null;
  const firstShare = Number(ratio?.[1]);
  const secondShare = Number(ratio?.[2]);
  const proportions = slider.min >= 0 && firstShare > 0 && secondShare > 0 && Number.isFinite(firstShare + secondShare);
  const firstAmount = proportions ? value * firstShare / (firstShare + secondShare) : 0;
  const secondAmount = value - firstAmount;
  const path = graphPath(label, value, slider.min, slider.max, progress);
  return (
    <svg className="oc-lesson-canvas" viewBox="0 0 240 140" role="img"
      aria-label={slider.label + " at " + value + (proportions
        ? ", pigment amounts " + Math.round(firstAmount * 100) / 100 + " and " + Math.round(secondAmount * 100) / 100 : "")}>
      {proportions ? <>
        <path className="oc-lesson-gridline" d="M18 20V120H222" />
        <rect x="18" y="35" width={Math.max(0, firstAmount / slider.max * 204)} height="28" rx="5" fill="#5fa9ff" />
        <rect x="18" y="78" width={Math.max(0, secondAmount / slider.max * 204)} height="28" rx="5" fill="#f6ca57" />
      </> : path ? <>
        <path className="oc-lesson-gridline" d="M18 20V120H222 M18 70H222 M120 20V120" />
        <path d={path} className="oc-lesson-graph" />
      </> : <>
        <rect x="28" y="38" width={50 + 52 * progress} height="60" rx="8" fill="#5fa9ff" />
        <rect x={169 - 38 * progress} y="38" width={43 + 31 * (1 - progress)} height="60" rx="8"
          fill={"hsl(31 90% " + (18 + 54 * progress) + "%)"} />
      </>}
      {/bridge step/i.test(slider.label) && step.pairs.map(pair => {
        const x = 18 + (pair.value - slider.min) / (slider.max - slider.min) * 204;
        return <circle key={pair.id} cx={x} cy="70" r={pair.value === value ? 6 : 4} className="oc-lesson-point" />;
      })}
    </svg>
  );
}

function closestPoint(points: VisualPair[], value: number) {
  return points.reduce((nearest, candidate) =>
    Math.abs(candidate.value - value) < Math.abs(nearest.value - value) ? candidate : nearest, points[0]);
}

export function VisualBridge({
  step, busy, showTitle, onPass,
}: {
  step: Step;
  busy: boolean;
  showTitle: boolean;
  onPass: (mapping: number[], visited: number[]) => void;
}) {
  const { widget, pairs } = step;
  const [value, setValue] = useState(widget.slider.initial);
  const [selected, setSelected] = useState<number | null>(null);
  const [visited, setVisited] = useState<number[]>([closestPoint(pairs, widget.slider.initial).id]);
  const [mapping, setMapping] = useState<Record<number, number>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [preview, setPreview] = useState<Drag | null>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef<number | null>(null);
  const options = [...pairs.slice(1), pairs[0]];
  const active = closestPoint(pairs, value);

  function visit(next: number) {
    setValue(next);
    const point = closestPoint(pairs, next);
    setVisited(previous => previous.includes(point.id) ? previous : [...previous, point.id]);
  }

  function match(source: number | null, target: number) {
    if (source === null) {
      setNotice("Choose a checkpoint first.");
      return;
    }
    if (source !== target) {
      setNotice("Try another observation for " + pairs[source].cue + ".");
      return;
    }
    setMapping(previous => ({ ...previous, [source]: target }));
    setSelected(null);
    setNotice("Matched " + pairs[source].cue + ".");
  }

  function pointerMove(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 8) {
      setPreview({ id: start.id, x: event.clientX, y: event.clientY });
    }
  }

  function pointerUp(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    drag.current = null;
    setPreview(null);
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) return;
    suppressClick.current = start.id;
    const target = document.elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLButtonElement>("button[data-bridge-observation]")?.dataset.bridgeObservation;
    if (target !== undefined) match(start.id, Number(target));
    else setNotice("Drop the checkpoint on an observation.");
  }

  const complete = pairs.every(pair => mapping[pair.id] === pair.id && visited.includes(pair.id));
  return (
    <div className="oc-lesson-widget">
      {showTitle && <h2>{widget.title}</h2>}
      <p>{widget.instructions}</p>
      <BridgeCanvas step={step} value={value} />
      <label className="oc-lesson-slider">
        <span>{widget.slider.label} <output>{value}</output></span>
        <input type="range" min={widget.slider.min} max={widget.slider.max}
          step={widget.slider.step} value={value} onChange={event => visit(Number(event.target.value))} />
      </label>
      <div className="oc-lesson-checkpoints" aria-label="Checkpoints">
        {pairs.map(point => (
          <button key={point.id} type="button" aria-pressed={value === point.value} onClick={() => visit(point.value)}>
            {point.cue}
          </button>
        ))}
      </div>
      <p className="oc-lesson-observation" role="status">{active.observation}</p>
      <section aria-labelledby="oc-lesson-mapper">
        <h3 id="oc-lesson-mapper">Match the analogies</h3>
        <p>Drag a checkpoint to its observation, or select a checkpoint and then an observation.</p>
        <div className="oc-lesson-mapper">
          <div aria-label="Checkpoints to match">
            {pairs.map(pair => (
              <button type="button" key={pair.id} className="oc-lesson-source"
                aria-pressed={selected === pair.id} disabled={mapping[pair.id] !== undefined}
                onPointerDown={event => {
                  if (event.button !== 0 || !event.isTrusted) return;
                  suppressClick.current = null;
                  drag.current = { id: pair.id, x: event.clientX, y: event.clientY };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={pointerMove}
                onPointerUp={pointerUp}
                onPointerCancel={() => { drag.current = null; setPreview(null); }}
                onClick={event => {
                  if (suppressClick.current === pair.id && event.detail > 0) {
                    suppressClick.current = null;
                    return;
                  }
                  setSelected(pair.id);
                }}>
                {pair.cue}{mapping[pair.id] !== undefined ? " · matched" : ""}
              </button>
            ))}
          </div>
          <div aria-label="Observations">
            {options.map(pair => (
              <button type="button" key={pair.id} data-bridge-observation={pair.id}
                disabled={mapping[pair.id] !== undefined}
                onClick={() => match(selected, pair.id)}>
                {pair.observation}
              </button>
            ))}
          </div>
        </div>
        {preview && <span className="oc-lesson-drag-preview" aria-hidden="true"
          style={{ left: preview.x, top: preview.y }}>{pairs[preview.id].cue}</span>}
        {notice && <p role="status" className="oc-lesson-muted">{notice}</p>}
      </section>
      <TactileButton disabled={!complete || busy}
        onClick={() => onPass(pairs.map(pair => mapping[pair.id]), visited)}>
        Continue to transfer
      </TactileButton>
    </div>
  );
}
