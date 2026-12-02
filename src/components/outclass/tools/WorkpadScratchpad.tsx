"use client";

import { useEffect, useId, useRef, useState, type PointerEvent } from "react";

type Point = { x: number; y: number };
type Stroke = Point[];

function ink(canvas: HTMLCanvasElement, points: Stroke, previous?: Point) {
  const context = canvas.getContext("2d");
  if (!context || !points.length) return;
  context.strokeStyle = "#a5d6ff";
  context.fillStyle = "#a5d6ff";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.lineJoin = "round";
  const first = previous ?? points[0];
  context.beginPath();
  if (!previous && points.length === 1) {
    context.arc(first.x, first.y, 2, 0, 2 * Math.PI);
    context.fill();
  } else {
    context.moveTo(first.x, first.y);
    for (const { x, y } of points) context.lineTo(x, y);
    context.stroke();
  }
}

function position(event: PointerEvent<HTMLCanvasElement>): Point {
  const canvas = event.currentTarget;
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  return { x: Math.min(1, Math.max(0, x)) * canvas.width, y: Math.min(1, Math.max(0, y)) * canvas.height };
}

function Sketch() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<{ pointerId: number; points: Stroke } | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!context || !element) return;
    context.clearRect(0, 0, element.width, element.height);
    strokes.forEach(points => ink(element, points));
    if (drawing.current) ink(element, drawing.current.points);
  }, [strokes]);

  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || event.button !== 0 || drawing.current) return;
    const points = [position(event)];
    drawing.current = { pointerId: event.pointerId, points };
    event.currentTarget.setPointerCapture(event.pointerId);
    ink(event.currentTarget, points);
  }

  function extend(event: PointerEvent<HTMLCanvasElement>) {
    const active = drawing.current;
    if (!active || active.pointerId !== event.pointerId || active.points.length >= 3072) return;
    const point = position(event);
    ink(event.currentTarget, [point], active.points.at(-1));
    active.points.push(point);
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    const active = drawing.current;
    if (!active || active.pointerId !== event.pointerId) return;
    drawing.current = null;
    setStrokes(previous => [...previous.slice(-99), active.points]);
  }

  return (
    <details className="oc-workpad-sketch">
      <summary>Sketch</summary>
      <canvas ref={canvas} width={640} height={320} aria-label="Scratchpad drawing area"
        onPointerDown={begin} onPointerMove={extend} onPointerUp={finish}
        onPointerCancel={finish} onLostPointerCapture={finish}>
        Use the text scratchpad if drawing is unavailable.
      </canvas>
      <div className="oc-workpad-sketch-actions">
        <button type="button" disabled={!strokes.length} onClick={() => setStrokes(previous => previous.slice(0, -1))}>Undo stroke</button>
        <button type="button" disabled={!strokes.length} onClick={() => setStrokes([])}>Clear sketch</button>
      </div>
    </details>
  );
}

export function Scratchpad({ questionKey, canPin }: { questionKey: string; canPin: boolean }) {
  const noteId = useId();
  const lastQuestion = useRef(questionKey);
  const [pinned, setPinned] = useState(false);
  const [notes, setNotes] = useState("");
  const [sketchVersion, setSketchVersion] = useState(0);

  useEffect(() => {
    if (lastQuestion.current === questionKey) return;
    lastQuestion.current = questionKey;
    if (!pinned) {
      setNotes("");
      setSketchVersion(version => version + 1);
    }
  }, [pinned, questionKey]);

  return (
    <div className="oc-workpad-notes">
      <div className="oc-workpad-note-field">
        <label htmlFor={noteId}>Scratchpad notes</label>
        <textarea id={noteId} maxLength={4000} rows={4} value={notes} placeholder="Jot down your steps…"
          onChange={event => setNotes(event.target.value)} />
      </div>
      {canPin && <label className="oc-workpad-pin">
        <input type="checkbox" checked={pinned} onChange={event => setPinned(event.target.checked)} />
        Keep notes and sketch across lesson steps
      </label>}
      <Sketch key={sketchVersion} />
    </div>
  );
}
