"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import type { LessonStep } from "@/lib/outclass/lessons/contract";
import { BridgeCanvas } from "./BridgeCanvas";
import { SequenceBoard } from "./SequenceBoard";
import styles from "./VisualBridge.module.css";

type Step = Extract<LessonStep, { kind: "visual_bridge" }>;
type Props = {
  step: Step;
  busy: boolean;
  showTitle: boolean;
  method?: readonly string[];
  onPass: (mapping: number[], visited: number[]) => void;
};

const filler = /^apply\s+(?:[“"‘']|what you know about\b|.+?\s+to (?:the new skill|practice)\b)/i;

// The seeded board used to repeat the same generic bridge sentence in the
// prompt and answer. Use the skill's concrete method for its two checkpoints.
export function checkpointFor(step: Step, index: number, method?: readonly string[]) {
  const { pairs, widget } = step;
  const current = pairs[index];
  const simulation = "visualType" in widget && widget.visualType !== "evidence_board";
  const seeded = !simulation && pairs.length === 2 &&
    (pairs[0].cue === "Skill connection" || filler.test(pairs[0].observation));
  const guided = seeded && method?.length === 3 && method.every(step => step.trim());
  const start = method?.[0] || "Recall a simpler example and identify what you already know.";
  const choices = pairs.map(pair => ({
    id: pair.id,
    text: guided ? method[pair.id === 0 ? 0 : 2]
      : filler.test(pair.observation) ? start : pair.observation,
  }));
  if (guided) {
    // The middle move is a distractor, never a valid server checkpoint.
    choices.push({ id: -1, text: method[1] });
    if (index === 1) choices.shift();
  }

  const question = guided ? index === 0 ? "What should you do first?" : "Which step finishes the method?"
    : seeded ? index === 0 ? "Which idea helps you get started?" : "What should you check at the end?"
    : simulation ? "What happens at this setting?" : "Which detail fits “" + current.cue + "”?";
  const concept = simulation ? widget.instructions.trim() : step.concept.trim();
  const context = !filler.test(concept) && concept !== widget.title && !choices.some(c => c.text === concept)
    ? concept : null;
  const cue = simulation ? current.cue : null;

  // A stable order avoids layout changes on retries and hydration. Preserve
  // the current pair's ID if two stored observations have identical wording.
  const unique = new Map<string, typeof choices[number]>();
  for (const option of choices) {
    if (!unique.has(option.text) || option.id === current.id) unique.set(option.text, option);
  }
  const order = [...unique.values()];
  let seed = 0;
  for (const letter of widget.title + current.cue) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0;
  for (let i = order.length - 1; i > 0; i--) {
    const swap = seed % (i + 1);
    [order[i], order[swap]] = [order[swap], order[i]];
    seed = Math.floor(seed / (i + 1));
  }
  return { simulation, question, cue, context, options: order, middle: guided ? method[1] : undefined };
}

export function VisualBridge(props: Props) {
  const { step, busy, onPass } = props;
  if (step.puzzleOrder) return <>
    {!filler.test(step.concept) && <p className="oc-lesson-source mb-4">{step.concept}</p>}
    <SequenceBoard title={step.widget.title} pairs={step.pairs} order={step.puzzleOrder} busy={busy} onPass={onPass} />
  </>;
  return <Checkpoints {...props} />;
}

function Checkpoints({ step, busy, showTitle, method, onPass }: Props) {
  const { widget, pairs } = step;
  const [answers, setAnswers] = useState<{ visited: number; choice: number }[]>([]);
  const [choice, setChoice] = useState<number | null>(null);
  const [value, setValue] = useState(widget.slider.initial);
  const index = answers.length;
  const current = pairs[index];
  const { simulation, question, cue, context, options, middle } = checkpointFor(step, index, method);
  const ready = !simulation || Math.abs(current.value - value) < 1e-8;
  const correct = choice === current.id;
  const final = index === pairs.length - 1;
  const promptId = useId();
  const prompt = useRef<HTMLHeadingElement>(null);
  const advance = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (index > 0) prompt.current?.focus();
  }, [index]);
  useEffect(() => {
    if (correct) advance.current?.focus();
  }, [correct]);

  function visit(next: number) {
    setValue(next);
    setChoice(null);
  }

  function next() {
    if (!ready || !correct || busy) return;
    const completed = [...answers, { visited: current.id, choice }];
    if (final) {
      onPass(completed.map(a => a.choice), completed.map(a => a.visited));
      return;
    }
    setAnswers(completed);
    setChoice(null);
  }

  const retry = middle ? choice === -1 ? "That’s the middle step. " + (index ? "What follows it?" : "What comes before it?")
    : "That comes later. Look for the action that sets up the problem."
    : choice === null ? "" : "That fits “" + pairs[choice].cue + "”. Try another answer.";
  return <div className={"oc-lesson-widget " + styles.board}>
    {showTitle && <h2>{widget.title}</h2>}
    {context && <p>{context}</p>}
    <div className={styles.progress}>
      <span>Checkpoint {index + 1} of {pairs.length}</span>
      <div aria-hidden="true">{pairs.map((pair, i) => <span key={pair.id} data-state={i < index || i === index && correct
        ? "done" : i === index ? "active" : "later"} />)}</div>
    </div>
    <h3 id={promptId} tabIndex={-1} ref={prompt}>
      {cue && <span>{cue}</span>}{ready ? question : "Move the slider to this setting."}
    </h3>
    {simulation && <>
      <BridgeCanvas widget={widget} value={value} position={current.id} />
      <label className="oc-lesson-slider">
        <span>{widget.slider.label}<output>{value}</output></span>
        <input type="range" min={widget.slider.min} max={widget.slider.max} disabled={busy || correct}
          step={widget.slider.step} value={value} onChange={event => visit(Number(event.target.value))} />
      </label>
    </>}
    {!ready ? <div className={styles.move}>
      <p role="status">You’re at {value}. Explore freely, then return to {current.value} to answer.</p>
      <button className="oc-button oc-button--secondary" disabled={busy} type="button" onClick={() => { visit(current.value); prompt.current?.focus(); }}>
        Show {current.cue}</button>
    </div> : <div role="group" aria-labelledby={promptId} className={styles.options} key={index}>
      {options.map((option, i) => <button type="button" key={option.id} disabled={busy || correct}
        data-result={choice === option.id ? correct ? "right" : "retry" : undefined}
        onClick={() => setChoice(option.id)}>
        <span aria-hidden="true">{choice !== option.id ? String.fromCharCode(65 + i)
          : correct ? <Check size={17} /> : <RotateCcw size={16} />}</span>
        {option.text}
      </button>)}
    </div>}
    <div role="status" className={styles.feedback} data-correct={correct}>
      {choice !== null && (correct
        ? final ? "Correct. You’ve finished every checkpoint." : "Correct. Let’s try the next one."
        : retry)}
    </div>
    {correct && final && middle && <ol className={styles.recap} aria-label="Complete method">
      {method?.map((text, i) => <li key={i}>{text}</li>)}
    </ol>}
    {correct && <button ref={advance} className="oc-button oc-button--primary" disabled={busy} type="button" onClick={next}>
      {busy ? "Saving…" : final ? "Continue" : "Next checkpoint"} <ArrowRight size={17} aria-hidden="true" />
    </button>}
  </div>;
}
