"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  gradeSandbox, sandboxSnippet, sandboxTrace, type SandboxEvidence, type SandboxExercise,
  type SandboxResult, type SandboxValue,
} from "@/lib/outclass/lessons/sandbox";
import { TactileButton } from "../ui/TactileButton";
import "./code-sandbox.css";

const modes = [
  { id: "fill", label: "Fill the block" },
  { id: "bug", label: "Bug hunt" },
  { id: "trace", label: "Trace variables" },
] as const;
type Mode = (typeof modes)[number]["id"];

function literal(value: SandboxValue | null) {
  return value === null ? "No result" : JSON.stringify(value);
}

function TestResults({ result }: { result: SandboxResult }) {
  return (
    <div aria-live="polite">
      {result.note && <p>{result.note}</p>}
      <ul className="oc-sandbox-tests">
        {result.rows.map(row => <motion.li key={literal(row.input)} data-pass={row.passed}
          initial={{ opacity: 0.5 }} animate={{ opacity: 1 }}>
          <span>{row.passed ? "Passed" : "Try again"} · {row.inputs ? String(row.input) : "input " + literal(row.input)}</span>
          {result.mode === "trace" && !row.passed
            ? <small>Prediction {literal(row.actual)}</small>
            : <small>Expected {literal(row.expected)} · got {literal(row.actual)}</small>}
        </motion.li>)}
      </ul>
    </div>
  );
}

function TraceControls({
  exercise, predictions, onChange,
}: {
  exercise: SandboxExercise;
  predictions: string[];
  onChange: (index: number, value: string) => void;
}) {
  const [testIndex, setTestIndex] = useState(0);
  const [line, setLine] = useState(0);
  const [playing, setPlaying] = useState(false);
  const test = exercise.cases[testIndex];
  const visible = sandboxTrace(exercise, test);
  const prediction = predictions[testIndex] ?? "";
  const correct = gradeSandbox(exercise, {
    mode: "trace", predictions,
  }).rows[testIndex].passed;
  const finalLine = visible.length - 1;
  const lastLine = correct ? finalLine : finalLine - 1;
  const resultName = exercise.domain?.resultName ?? "matches";

  useEffect(() => {
    if (!playing || line >= lastLine) return;
    const timer = setTimeout(() => setLine(line + 1), 650);
    return () => clearTimeout(timer);
  }, [lastLine, line, playing]);

  function selectCase(index: number) {
    setPlaying(false);
    setLine(0);
    setTestIndex(index);
  }

  return (
    <div>
      <div className="oc-sandbox-toolbar" aria-label="Trace cases">
        {exercise.cases.map((item, index) => <button type="button" key={literal(item.input)}
          aria-pressed={testIndex === index} onClick={() => selectCase(index)}>
          Case {index + 1}{predictions[index] ? " · entered" : ""}
        </button>)}
      </div>
      <ol className="oc-sandbox-lines">
        {visible.map((entry, index) => <li key={index} data-active={line === index}>
          <code>{index === finalLine && (!correct || line < finalLine)
            ? (exercise.domain?.resultName ?? "result") + " = …" : entry}</code>
        </li>)}
      </ol>
      <label className="oc-lesson-slider">
        <span>Trace line {line + 1}</span>
        <input type="range" min="0" max={lastLine} value={Math.min(line, lastLine)} onChange={event => {
          setPlaying(false);
          setLine(Number(event.target.value));
        }} />
      </label>
      <div className="oc-sandbox-toolbar">
        <button type="button" disabled={line >= lastLine} onClick={() => setPlaying(!playing)}>
          {playing && line < lastLine ? "Pause trace" : "Play trace"}
        </button>
        <button type="button" disabled={line >= lastLine} onClick={() => { setPlaying(false); setLine(line + 1); }}>
          Step forward
        </button>
      </div>
      <label className="oc-sandbox-input">
        Predict the value of <code>{resultName}</code>
        <input value={prediction} maxLength={20}
          placeholder={!exercise.domain || typeof test.expected === "boolean" ? "true or false" : "Enter a number"} autoComplete="off"
          onChange={event => onChange(testIndex, event.target.value)} />
      </label>
      {prediction.trim() && (
        <p className="oc-lesson-muted" role="status">{correct
          ? "Prediction matched. Step forward to reveal the result, then try the next case."
          : exercise.domain ? "Substitute this case’s values into the expression and try again."
            : "Check whether this case input equals the trigger."}</p>
      )}
    </div>
  );
}

export function CodeSandbox({
  exercise, title, busy, onPass,
}: {
  exercise: SandboxExercise;
  title?: string;
  busy: boolean;
  onPass: (evidence: SandboxEvidence) => void;
}) {
  const [mode, setMode] = useState<Mode>("fill");
  const [expression, setExpression] = useState("");
  const [bugLine, setBugLine] = useState<number | null>(null);
  const [predictions, setPredictions] = useState<string[]>(exercise.cases.map(() => ""));
  const [result, setResult] = useState<SandboxResult | null>(null);
  const [runs, setRuns] = useState(0);
  const [hintCount, setHintCount] = useState(0);
  const { domain } = exercise;
  const scalarExercise = !domain && exercise.sourceCode.split("\n")[0].trim() === "result = ___";
  const evidence: SandboxEvidence = mode === "trace" ? { mode, predictions }
    : mode === "bug" ? { mode, line: bugLine ?? 0, expression }
      : { mode, expression };
  const ready = mode === "trace" ? predictions.every(prediction => prediction.trim())
    : expression.trim() && (mode !== "bug" || bugLine !== null);

  function switchMode(next: Mode) {
    setMode(next);
    setExpression("");
    setBugLine(null);
    setResult(null);
    setHintCount(0);
  }

  function updatePrediction(index: number, value: string) {
    setPredictions(previous => previous.map((entry, i) => i === index ? value : entry));
    setResult(null);
  }

  return (
    <div className="oc-lesson-widget">
      {title && <h2>{title}</h2>}
      {domain && <p>{domain.scenario} {exercise.instructions}</p>}
      <div className="oc-sandbox-toolbar" aria-label="Sandbox modes">
        {modes.map(option => <button type="button" key={option.id} aria-pressed={option.id === mode}
          onClick={() => switchMode(option.id)}>{option.label}</button>)}
      </div>
      {mode === "trace" ? <TraceControls exercise={exercise} predictions={predictions} onChange={updatePrediction} />
        : <>
          {mode === "bug" ? <>
            <p>Select the buggy line and write a replacement for its expression.</p>
            <ol className="oc-sandbox-lines">
              {sandboxSnippet(exercise).map((line, index) => (
                <li key={index} data-active={bugLine === index + 1}>
                  <button type="button" className="oc-sandbox-line" aria-pressed={bugLine === index + 1}
                    onClick={() => { setBugLine(index + 1); setResult(null); }}>
                    <code>{line}</code>
                  </button>
                </li>
              ))}
            </ol>
          </> : <>
            {!domain && <p>{exercise.instructions}</p>}
            <pre className="oc-sandbox-code"><code>{domain && <>{'function solve(' + domain.variables.join(", ") + ') {\n  const '}</>}
              {domain?.resultName ?? "result"} = <mark>___</mark>
              {domain && ";\n  return " + domain.resultName + ";\n}"}</code></pre>
            {!domain && <details>
              <summary>Read the source example</summary>
              <pre className="oc-sandbox-code"><code>{exercise.sourceCode}</code></pre>
            </details>}
          </>}
          <ul className="oc-sandbox-examples" data-domain={Boolean(domain)} aria-label="Test cases">
            {exercise.cases.map((test, index) => test.inputs ? <li key={literal(test.input)}>
              <span>{test.input}</span>
              <div className="oc-sandbox-case-values">
                {Object.entries(test.inputs).map(([name, value]) => <code key={name}>{name} = {literal(value)}</code>)}
              </div>
              <small>Expected <code>{literal(test.expected)}</code></small>
            </li> : <li key={literal(test.input)}><code>{literal(test.input)}</code>
              <span aria-hidden="true"> → </span><code>{literal(test.expected)}</code>
              {mode === "fill" && !scalarExercise && <small> case{index + 1} → result{index + 1}</small>}</li>)}
          </ul>
          <label className="oc-sandbox-input">
            {mode === "bug" ? "Replacement expression" : "Complete the expression"}
            <input value={expression} maxLength={240} autoComplete="off" spellCheck={false}
              placeholder={domain ? "Use " + domain.variables[0] + "…" : mode === "bug" ? "input … trigger" : "input + 1"}
              onChange={event => { setExpression(event.target.value); setResult(null); }} />
          </label>
        </>}
      {hintCount > 0 && <p className="oc-lesson-observation">{domain ? domain.hints[0] : mode === "trace"
        ? "The comparison is true only for the case that equals the trigger."
        : mode === "bug" ? "Trace the matches value to the return line. Equality and inequality test opposite cases."
          : scalarExercise ? "Use input as a number or true/false value. Combine it with arithmetic or a comparison."
            : "Use input, trigger, arithmetic, comparisons, or a condition such as input === trigger ? 1 : 0."}</p>}
      {hintCount > 1 && <p className="oc-lesson-observation">{domain ? domain.hints[1] : mode === "trace"
        ? "Step to line 3 and compare the two displayed values before entering your prediction."
        : mode === "bug" ? "The matches comparison decides whether to return the first case's output."
          : scalarExercise ? "Compare inputs and results to find one rule that works for every example."
            : "For long values, refer to the examples by name, such as input === case1 ? result1 : result2."}</p>}
      {hintCount < 2 && <button type="button" className="oc-lesson-hint" onClick={() => setHintCount(hintCount + 1)}>
        {hintCount ? "Show next hint" : "Show hint"}
      </button>}
      {result && <TestResults key={runs} result={result} />}
      <div className="oc-lesson-actions">
        <TactileButton variant={result?.passed ? "secondary" : "primary"} disabled={!ready || busy}
          onClick={() => {
            setResult(gradeSandbox(exercise, evidence));
            setRuns(previous => previous + 1);
          }}>Run test cases</TactileButton>
        <TactileButton variant={result?.passed ? "primary" : "secondary"} disabled={!result?.passed || busy}
          onClick={() => onPass(evidence)}>Continue to transfer</TactileButton>
      </div>
    </div>
  );
}
