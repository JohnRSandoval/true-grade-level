"use client";

import React, { useEffect, useMemo, useReducer, useRef, useState, type PointerEvent } from "react";
import { ArrowRight, BookOpen, ChartSpline, Check, Gamepad2, MessageCircleMore, Minus, Plus, RotateCcw } from "lucide-react";
import type { GraphPrediction } from "@/lib/outclass/graph-predictions";
import { GraphPredictionCheck } from "./GraphPredictionCheck";
import { checkPoint, type GraphProgress } from "./graph-progress";
import { graphGoalSteps, graphValue, type GameRounds, type OttoActivityData } from "@/lib/outclass/otto-activity";
import { initialPractice, practiceReducer } from "./practice-rounds";
import { OttoMarkdown } from "./OttoMarkdown";
import css from "./OttoActivity.module.css";

type Graph = Extract<OttoActivityData, { kind: "graph" }>;
type Sequence = Exclude<OttoActivityData, Graph>;
type Tell = { onTellOtto: (message: string) => void };
type Practice = { retryRounds?: GameRounds };
type Prediction = { prediction?: GraphPrediction };

export function OttoActivity({ activity, retryRounds, prediction, onTellOtto }: { activity: OttoActivityData } & Tell & Practice & Prediction) {
  const [Icon, label] = activity.kind === "graph" ? [ChartSpline, "Interactive graph"] as const
    : activity.kind === "lesson" ? [BookOpen, "Mini lesson"] as const : [Gamepad2, "Quick game"] as const;
  return <section className={css.card} aria-label={activity.title} key={JSON.stringify(activity)}>
    <span className={css.label}><Icon size={17} aria-hidden />{label}</span>
    <h3>{activity.title}</h3>
    {activity.kind === "graph" ? <GraphActivity graph={activity} prediction={prediction} onTellOtto={onTellOtto} />
      : <SequenceActivity activity={activity} retryRounds={retryRounds} onTellOtto={onTellOtto} />}
  </section>;
}

function display(n: number) {
  return String(Number(n.toPrecision(7)));
}

function formula({ curve, a, b, c }: Graph) {
  let result = "";
  function append(n: number, term = "") {
    if (!n) return;
    result += n < 0 ? (result ? " − " : "−") : result ? " + " : "";
    if (Math.abs(n) !== 1 || !term) {
      result += display(Math.abs(n));
      if (term && !term.startsWith("x")) result += " × ";
    }
    result += term;
  }
  if (curve === "quadratic") { append(a, "x²"); append(b, "x"); }
  if (curve === "linear") append(a, "x");
  if (curve === "exponential") append(a, display(b) + "^x");
  if (curve === "logarithmic") append(a, "log(x)");
  append(curve === "linear" ? b : c);
  return "y = " + (result || "0") + (curve === "logarithmic" && a ? ` (base ${display(b)})` : "");
}

function GraphActivity({ graph, prediction, onTellOtto }: { graph: Graph } & Tell & Prediction) {
  const { xMin, xMax, step, goalY } = graph;
  const count = Math.floor((xMax - xMin) / step + 1e-8);
  const value = (i: number) => Math.min(xMax, xMin + step * i);
  const goals = useMemo(() => graphGoalSteps(graph), [graph]);
  const middle = Math.round(count / 2);
  const start = [middle, 0, count, 1].find(i => !goals.includes(i)) ?? middle;
  const [index, setIndex] = useState(start);
  const [{ found, message }, setProgress] = useState<GraphProgress>({ found: [], message: "" });
  const slider = useRef<HTMLInputElement>(null);
  const challenge = prediction && goalY !== null && goals.length > 0;
  const unlocked = challenge && found.length === goals.length;
  const [pin, setPin] = useState<number | null>(null);
  const x = value(index);
  const y = graphValue(graph, x);
  const pinY = pin === null ? null : graphValue(graph, pin);
  const matched = goals.includes(index);
  const rule = formula(graph);

  const { X, Y, line, bottom, top } = useMemo(() => {
    const xs = Array.from({ length: 201 }, (_, i) => xMin + (xMax - xMin) * (i / 200));
    // Include the exact vertex in the scale when it lies between sample points.
    if (graph.curve === "quadratic" && graph.a !== 0) {
      const vertex = -graph.b / (2 * graph.a);
      if (vertex > xMin && vertex < xMax) xs.push(vertex);
    }
    const points = xs.sort((l, r) => l - r).map(t => ({ x: t, y: graphValue(graph, t) }));
    const ys = points.map(p => p.y);
    const lo = Math.min(...ys), hi = Math.max(...ys);
    const margin = (hi - lo) * .08 || 1;
    const bottom = lo - margin, top = hi + margin;
    const X = (n: number) => 22 + 256 * ((n - xMin) / (xMax - xMin));
    const Y = (n: number) => 24 + 135 * ((top - n) / (top - bottom));
    return { X, Y, bottom, top, line: points.map(p => X(p.x).toFixed(2) + "," + Y(p.y).toFixed(2)).join(" ") };
  }, [graph, xMin, xMax]);

  function selectPoint(next: number) {
    setIndex(next);
    if (message) setProgress({ found, message: "" });
  }

  function restart() {
    setProgress({ found: [], message: "" });
    setIndex(start);
    setPin(null);
    slider.current?.focus();
    slider.current?.scrollIntoView({ block: "center" });
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const { x: pointer } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    selectPoint(Math.max(0, Math.min(count, Math.round((pointer - 22) / 256 * ((xMax - xMin) / step)))));
  }

  const saved = found.map(i => "(" + display(value(i)) + ", " + display(graphValue(graph, value(i))) + ")").join(" and ");
  const coord = `(${display(x)}, ${display(y)})`;
  const previous = pin !== null && pinY !== null ? `(${display(pin)}, ${display(pinY)})` : "";
  const observation = "For " + rule + ", I found ";
  const question = unlocked
    ? observation + saved + ". " + prediction.prompt + " Can you help me reason it out?"
    : found.length && challenge
      ? observation + saved + ". How can I find the other crossing?"
      : observation + (previous ? previous + " and " : "") + coord + ". " + (!matched && goalY !== null
        ? "How should I move toward y = " + display(goalY) + "?" : "Can you explain why the graph behaves this way?");

  return <>
    {challenge && <div className={css.stage}>{unlocked
      ? "Step 1 complete" : "Step 1 of 2 · " + (goals.length === 1 ? "Find the point" : "Find both crossings")}</div>}
    <OttoMarkdown text={graph.instruction} />
    <div className={css.plot}>
      <div className={css.rule}>{rule.includes("^x")
        ? <>{rule.split("^x")[0]}<sup>x</sup>{rule.split("^x")[1]}</> : rule}</div>
      <svg viewBox="0 0 300 200" role="img" aria-label={`${rule}. x from ${xMin} to ${xMax}. Current point ${coord}.`}
        onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); move(event); }}
        onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event); }}>
        <rect x="22" y="24" width="256" height="135" rx="4" fill="#fff" />
        {[0, 1, 2, 3, 4].map(i =>
          <path key={i} d={`M22 ${24 + 33.75 * i}h256 M${22 + 64 * i} 24v135`} stroke="#d7e4f5" />)}
        {xMin <= 0 && xMax >= 0 && <path d={`M${X(0)} 24v135`} stroke="#607491" strokeWidth="1.5" />}
        {bottom <= 0 && top >= 0 && <path d={`M22 ${Y(0)}h256`} stroke="#607491" strokeWidth="1.5" />}
        <g fontSize="13" fill="#42577d" fontWeight="650">
          <text x="22" y="16">y · {display(top)}</text>
          <text x="22" y="176">y · {display(bottom)}</text>
          <text x="22" y="195">{display(xMin)}</text>
          <text x="150" y="195" textAnchor="middle">x</text>
          <text x="278" y="195" textAnchor="end">{display(xMax)}</text>
        </g>
        {goalY !== null && <path d={`M22 ${Y(goalY)}h256`} stroke={matched ? "#008163" : "#d06a27"} strokeDasharray="5 4" strokeWidth="2" />}
        <polyline points={line} stroke="#3159ec" strokeWidth="3.5" strokeLinejoin="round" fill="none" />
        {pin !== null && pinY !== null && <g>
          <path d={`M${X(pin)} ${Y(pinY)}H${X(x)}V${Y(y)}`} strokeDasharray="4 3" strokeWidth="2" stroke="#8249bd" fill="none" />
          <circle cx={X(pin)} cy={Y(pinY)} r="5" fill="#8249bd" stroke="white" strokeWidth="2" />
        </g>}
        <path d={`M22 ${Y(y)}H${X(x)}V159`} strokeDasharray="3 3" fill="none" stroke="#3459f5" />
        {found.map(i => <circle key={i} cx={X(value(i))} cy={Y(graphValue(graph, value(i)))} r="9.5" stroke="#047963" strokeWidth="2.5" fill="#a7f3d0" />)}
        <circle cx={X(x)} cy={Y(y)} r="7" stroke="white" strokeWidth="3" fill={matched ? "#008163" : "#173dc9"} />
      </svg>
      <div className={css.coordinates} role="status">
        <b>{coord}</b>
        {goalY !== null && <span data-hit={matched}>{matched ? "Reached" : "Goal"} y = {display(goalY)}</span>}
      </div>
      <div className={css.range}>
        <button type="button" disabled={index === 0} onClick={() => selectPoint(index - 1)} aria-label="Decrease x"><Minus size={17} /></button>
        <input ref={slider} aria-label="x coordinate" aria-valuetext={display(x)} type="range" min={0} max={count}
          step={1} value={index} onChange={event => selectPoint(Number(event.target.value))} />
        <button type="button" disabled={index === count} onClick={() => selectPoint(index + 1)} aria-label="Increase x"><Plus size={17} /></button>
      </div>
      {pin !== null && pinY !== null && <p className={css.delta}>
        Pinned {previous}<br />Δx = {display(x - pin)} · Δy = {display(y - pinY)}
      </p>}
      <div className={css.controls}>
        {challenge && !unlocked && <button type="button" className={css.next}
          onClick={() => setProgress(checkPoint(found, goals, index, y, goalY))}>Check point</button>}
        <button className={css.pin} type="button" onClick={() => setPin(pin === null ? x : null)}>
          {pin === null ? "Pin point to compare" : "Clear pinned point"}
        </button>
      </div>
      {challenge && <div role="status" className={css.checkpoint}>
        {saved && <strong><Check size={16} aria-hidden />{saved}</strong>}
        {message && <p>{message}</p>}
      </div>}
    </div>
    {unlocked && <GraphPredictionCheck prediction={prediction} onRestart={restart} />}
    <Ask onClick={() => onTellOtto(question)} />
  </>;
}

function Ask({ onClick }: { onClick: () => void }) {
  return <button type="button" className={css.ask} onClick={onClick}><MessageCircleMore size={16} /> Ask about this</button>;
}

function SequenceActivity({ activity, retryRounds, onTellOtto }: { activity: Sequence } & Tell & Practice) {
  const game = activity.kind === "game";
  const size = game ? activity.rounds.length : activity.steps.length;
  const [state, dispatch] = useReducer(practiceReducer, size, initialPractice);
  const { position, selected, queue, missed, review, rotation, firstMisses } = state;
  const original = queue[position];
  const total = queue.length;
  const step = !game ? activity.steps[original] : null;
  const parallel = game && retryRounds?.length === size ? retryRounds : undefined;
  // A second miss returns to the original after the related example.
  const alternate = parallel && review % 2 === 1;
  const q = game ? (alternate ? parallel[original] : activity.rounds[original]) : step?.check;
  const correct = q?.correctIndex === selected;
  const ready = !q || selected !== null;
  const end = ready && position === total - 1;
  const points = position + Number(ready) - missed.length;
  const options = q?.options.map((_, i) => (i + rotation + original) % q.options.length) ?? [];
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selected !== null) feedback.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  useEffect(() => {
    if (!position && !rotation) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }, [position, rotation]);

  const summary = q ? `For “${q.prompt}”${selected === null ? ", can I have a hint?" :
    ` I chose “${q.options[selected]}”. Can you explain ${correct ? "why this works" : "where my reasoning might have gone wrong"}?`}`
    : `Can you give me a different example for “${step?.heading}” in “${activity.title}”?`;

  return <>
    <div className={css.progress}>
      <h4 tabIndex={-1} ref={heading}>{review ? "Review" : game ? "Round" : "Step"} {position + 1} of {total}</h4>
      {review > 0 ? <span>{game ? "Round" : "Step"} {original + 1}{alternate && review === 1 && " · New question"}</span>
        : game && <span>{points} / {total} correct</span>}
    </div>
    <div className={css.meter} aria-hidden>{queue.map((source, i) =>
      <span key={source} data-on={i < position || i === position && ready} data-missed={missed.includes(source)} />)}</div>
    {step && <div className={css.step}><b>{step.heading}</b><OttoMarkdown text={step.body} /></div>}
    {q && <>
      <div className={css.prompt}><OttoMarkdown text={q.prompt} /></div>
      <div className={css.choices}>
        {options.map((o, i) => <button key={o} type="button" disabled={ready}
          data-mark={ready && o === q.correctIndex ? "right" : selected === o ? "wrong" : undefined}
          onClick={() => dispatch({ type: "answer", option: o, correctIndex: q.correctIndex })}>
          <span>{ready && o === q.correctIndex ? <Check size={16} aria-label={"Correct answer " + "ABCD"[i]} /> : "ABCD"[i]}</span>
          <OttoMarkdown text={q.options[o]} />
        </button>)}
      </div>
    </>}
    <div ref={feedback}>
      <div role="status">
        {q && ready && <div className={css.reason} data-correct={correct}>
          <b>{correct ? "You got it" : "Answer " + "ABCD"[options.indexOf(q.correctIndex)]}</b>
          <OttoMarkdown text={q.explanation} />
        </div>}
        {end && <div className={css.finish}>
          {review > 0 ? <>
            {missed.length ? <>{points} of {total} right on this review</> : "All caught up!"}
            {game && <small>First try · {size - firstMisses} of {size} correct</small>}
          </> : game ? <>You got {points} of {total} right</> : "Lesson complete"}
          {missed.length > 0 && <small>{parallel && !review
            ? "Try the same skills with new questions." : "Practice just the parts you missed."}</small>}
        </div>}
      </div>
      <div className={css.actions}>
        {end && missed.length > 0 && <button className={css.next} type="button" onClick={() => dispatch({ type: "retry" })}>
          <RotateCcw size={16} aria-hidden />Retry missed ({missed.length})
        </button>}
        {ready && (end
          ? <button className={missed.length ? css.ask : css.next} type="button" onClick={() => dispatch({ type: "replay" })}>
            <RotateCcw size={16} aria-hidden />{review || missed.length ? "Replay all" : "Replay"}
          </button>
          : <button className={css.next} type="button" onClick={() => dispatch({ type: "next" })}>
            Next <ArrowRight size={16} aria-hidden />
          </button>)}
        <Ask onClick={() => onTellOtto(summary)} />
      </div>
    </div>
  </>;
}
