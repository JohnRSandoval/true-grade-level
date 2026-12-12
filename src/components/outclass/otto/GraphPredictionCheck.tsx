"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, Lightbulb, RotateCcw } from "lucide-react";
import type { GraphPrediction } from "@/lib/outclass/graph-predictions";
import { checkPrediction, toggleSign } from "./graph-progress";
import css from "./OttoActivity.module.css";

type Result = ReturnType<typeof checkPrediction> | "hint" | "solution";

export function GraphPredictionCheck({ prediction, onRestart }: { prediction: GraphPrediction; onRestart: () => void }) {
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<Result>();
  const label = useId();
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const message = useRef<HTMLDivElement>(null);
  const done = result === "correct" || result === "solution";
  const showHint = result === "retry" || result === "hint";

  // Deliberately focus the prompt on unlock, leaving the mobile keyboard
  // closed until the learner chooses to enter their prediction.
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "nearest" });
  }, []);
  useEffect(() => {
    if (done) message.current?.focus({ preventScroll: true });
    if (result) message.current?.scrollIntoView({ block: "nearest" });
  }, [done, result]);

  function edit(value: string) {
    setDraft(value);
    if (result) setResult(showHint ? "hint" : undefined);
  }

  return <div className={css.prediction} role="group" aria-labelledby={label} ref={panel} tabIndex={-1}>
    <div className={css.stage}>Step 2 of 2 · Make a prediction</div>
    <p id={label}>{prediction.prompt}</p>
    {!done && <>
      <div className={css.entry}>
        <button type="button" className={css.sign} aria-label="Change sign" onClick={() => {
          edit(toggleSign(draft));
          input.current?.focus();
        }}>±</button>
        <input type="text" inputMode="numeric" autoComplete="off" maxLength={12} ref={input}
          aria-label={"Your prediction" + (prediction.unit ? " in " + prediction.unit : "")}
          aria-describedby={label} aria-invalid={result === "invalid" || result === "retry"}
          placeholder="Number" value={draft} onChange={e => edit(e.target.value)}
          onKeyDown={e => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            setResult(checkPrediction(draft, prediction.answer));
          }} />
        {prediction.unit && <span>{prediction.unit}</span>}
      </div>
      <div className={css.controls}>
        <button type="button" className={css.next} onClick={() => setResult(checkPrediction(draft, prediction.answer))}>Check answer</button>
        <button type="button" className={css.ask} onClick={() => setResult(showHint ? "solution" : "hint")}>
          <Lightbulb size={15} aria-hidden />{showHint ? "Show steps" : "Hint"}
        </button>
      </div>
    </>}
    <div ref={message} role="status" tabIndex={-1}>
      {result === "invalid" && <p className={css.reason}>Enter a whole number. Use ± to change its sign.</p>}
      {showHint && <p className={css.reason}>{result === "retry" && <b>Try again. </b>}{prediction.hint}</p>}
      {done && <div className={css.worked} data-solved={result === "correct"}>
        <strong>{result === "correct" ? <><CheckCircle2 size={17} aria-hidden />Challenge complete</> : "Worked example"}</strong>
        <p>{prediction.explanation}</p>
      </div>}
    </div>
    {done && <button type="button" className={css.ask} onClick={onRestart}>
      <RotateCcw size={15} aria-hidden />Restart challenge
    </button>}
  </div>;
}
