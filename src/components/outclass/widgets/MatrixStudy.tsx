"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, Minus, Plus } from "lucide-react";
import { matrixProblem, missions, samePoint, stretch, transform, type Matrix, type Point } from "@/lib/outclass/lessons/matrix";
import { TactileButton } from "../ui/TactileButton";
import { OttoMascot } from "../otto/OttoMascot";
import { MatrixPlot } from "./MatrixPlot";
import css from "./MatrixStudy.module.css";

function Product({ input, matrix }: { input: Point; matrix: Matrix }) {
  return <div className={css.product} role="img" aria-label={"Rows " + matrix.map(row => row.join(", ")).join(" and ") + " times column " + input.join(", ")}>
    <span className={css.bracket}>{matrix.flat().map((v, i) => <b key={i}>{v}</b>)}</span> ×
    <span className={css.bracket}>{input.map((v, i) => <b key={i}>{v}</b>)}</span>
    <span>=</span>
    <span className={css.bracket}><b>x′</b><b>y′</b></span>
  </div>;
}

type ChoiceProps = {
  question: { prompt: string; options: readonly string[]; mentalMathOnly?: boolean };
  selected?: number | null; onSelect?: (index: number | null) => void;
  children: ReactNode; disabled?: boolean;
};

export function PlotChoices({ question, selected, onSelect, children, disabled }: ChoiceProps) {
  const [prediction, predict] = useState<Point>([0, 0]);
  const task = matrixProblem(question);
  if (!task) return <>{children}</>;
  const point = selected != null ? task.choices[selected] ?? prediction : prediction;
  function move(next: Point) {
    if (disabled || !task) return;
    predict(next);
    const index = task.choices.findIndex(p => samePoint(next, p));
    onSelect?.(index < 0 ? null : index);
  }
  return <div className={css.split}>
    <div className={css.try}>
      <strong>Plot your prediction</strong>
      <MatrixPlot input={task.input} extent={task.extent} point={point} label="Your plot" onChange={move} disabled={disabled} />
    </div>
    <div className={css.options}>
      <Product matrix={task.matrix} input={task.input} />
      <p>{onSelect ? "Pick an answer to see it on the grid, or move the point to select a matching answer." :
        "Try a point first. Choose an answer below when you’re ready."}</p>
      {children}
    </div>
  </div>;
}

export function MatrixChallenge({ busy, onPass }: { busy: boolean; onPass: (points: [Point, Point]) => void }) {
  const [first, setFirst] = useState<Point | null>(null);
  const [point, setPoint] = useState<Point>([0, 0]);
  const [checked, setChecked] = useState(false);
  const [retried, setRetried] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (first) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    }
  }, [first]);
  const input = missions[first ? 1 : 0];
  const target = transform(stretch, input);
  const done = checked && samePoint(point, target);
  const row = point[0] !== target[0] ? 0 : 1;
  function move(next: Point) {
    if (busy || done) return;
    setChecked(false);
    setPoint(next);
  }
  function advance() {
    if (!done) {
      setChecked(true);
      if (!samePoint(point, target)) setRetried(true);
    } else if (first) onPass([first, point]);
    else {
      setFirst(point); setPoint([0, 0]); setChecked(false); setRetried(false);
    }
  }
  return <section className={css.challenge}>
    <div className={css.lead}>
      <span>Plot {first ? 2 : 1} of 2</span>
      <h2 ref={heading} tabIndex={-1} style={{ scrollMarginTop: 48 }}>Where does ({input.join(", ")}) land?</h2>
      <p>This matrix doubles the horizontal distance and triples the vertical distance. Keep the signs of both coordinates.</p>
    </div>
    <div className={css.split}>
      <div className={css.try}>
        <MatrixPlot extent={8} input={input} point={point} onChange={move} disabled={done || busy} label="Your plot" />
      </div>
      <div className={css.controls}>
        <Product input={input} matrix={stretch} />
        <p>Move the purple point to the output. You can also use the controls below.</p>
        {(["x", "y"] as const).map((axis, i) => <div key={axis} className={css.adjust}>
          <strong>{axis}′</strong>
          {([-1, 1] as const).map(delta => {
            const value = point[i] + delta;
            return <button key={delta} type="button" aria-label={(delta < 0 ? "Decrease " : "Increase ") + axis}
              disabled={done || busy || Math.abs(value) > 8} onClick={() => move(i === 0 ? [value, point[1]] : [point[0], value])}>
              {delta < 0 ? <Minus size={18} /> : <Plus size={18} />}
            </button>;
          })}
          <output>{point[i]}</output>
        </div>)}
        <div role="status">
          {checked && <div className={css.tip} data-win={done}>
            <OttoMascot mood={done ? "celebrating" : "encouraging"} size={49} />
            <div>{done ? <><strong>{retried ? "Nice correction!" : "Right on target!"}</strong>
              <p>2 × {input[0]} = {point[0]} and 3 × {input[1]} = {point[1]}.</p></> : <>
              <strong>{point[1-row] === target[1-row] ? "One coordinate is right." : "Try one row at a time."}</strong>
              <p>For {row ? "y′" : "x′"}, multiply {row ? "3" : "2"} by {input[row]}. Move {row ? "vertically" : "horizontally"}.</p></>}
            </div>
          </div>}
        </div>
        <TactileButton disabled={busy} type="button" onClick={advance}>
          {busy ? "Saving…" : done ? first ? "Continue to practice" : "Try the next point" : "Check my plot"}
          {done ? <ArrowRight size={17} /> : <Check size={17} />}
        </TactileButton>
      </div>
    </div>
  </section>;
}
