"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { VisualPair } from "@/lib/outclass/lessons/checks";
import type { LessonStep } from "@/lib/outclass/lessons/contract";
import { TactileButton } from "../ui/TactileButton";
import { BridgeCanvas } from "./BridgeCanvas";
import { SequenceBoard } from "./SequenceBoard";

type Step = Extract<LessonStep, { kind: "visual_bridge" }>;
type Drag = { id: number; x: number; y: number };

function closestPoint(points: VisualPair[], value: number) {
  return points.reduce((nearest, candidate) =>
    Math.abs(candidate.value - value) < Math.abs(nearest.value - value) ? candidate : nearest, points[0]);
}

type Props = {
  step: Step;
  busy: boolean;
  showTitle: boolean;
  onPass: (mapping: number[], visited: number[]) => void;
};

export function VisualBridge(props: Props) {
  const { step, busy, onPass } = props;
  if (step.puzzleOrder) return <SequenceBoard title={step.widget.title} pairs={step.pairs} order={step.puzzleOrder}
    busy={busy} onPass={onPass} />;
  return <ExploreAndMatch {...props} />;
}

function ExploreAndMatch({ step, busy, showTitle, onPass }: Props) {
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
    const point = pairs.find(pair => Math.abs(pair.value - next) < 1e-8);
    if (point) setVisited(previous => previous.includes(point.id) ? previous : [...previous, point.id]);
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
      <BridgeCanvas widget={widget} value={value} position={active.id} />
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
      <p className="oc-lesson-observation" role="status">{Math.abs(active.value - value) < 1e-8
        ? active.observation : "Select a checkpoint to see its observation."}</p>
      <section aria-labelledby="oc-lesson-mapper">
        <h3 id="oc-lesson-mapper">Match the observations</h3>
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
        Continue
      </TactileButton>
    </div>
  );
}
