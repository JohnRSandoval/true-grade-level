"use client";

import { Calculator, Delete, Pencil, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { calculatorInputLimit, calculateExpression, type AngleUnit } from "@/lib/outclass/calculator";
import { Scratchpad } from "./WorkpadScratchpad";
import "./workpad.css";

const keys: readonly [label: string, token: string, accessibleName?: string][] = [
  ["sin", "sin("], ["cos", "cos("], ["tan", "tan("], ["log", "log("], ["ln", "ln("],
  ["√", "√(", "Square root"], ["(", "("], [")", ")"], ["xʸ", "^", "xʸ, exponent"], ["π", "π", "Pi"],
  ["7", "7"], ["8", "8"], ["9", "9"], ["÷", "÷", "Divide"], ["ANS", "ANS", "ANS, previous answer"],
  ["4", "4"], ["5", "5"], ["6", "6"], ["×", "×", "Multiply"], ["", "delete", "Delete character"],
  ["1", "1"], ["2", "2"], ["3", "3"], ["−", "−", "Subtract"], ["Clear", "clear", "Clear expression"],
  ["0", "0"], [".", "."], ["+", "+", "Add"],
];

function CalculatorPanel() {
  const input = useRef<HTMLInputElement>(null);
  const [expression, setExpression] = useState("");
  const [answer, setAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<AngleUnit>("deg");

  function edit(value: string) {
    setExpression(value);
    setShowResult(false);
    setError("");
  }

  function press(token: string) {
    const start = input.current?.selectionStart ?? expression.length;
    const end = input.current?.selectionEnd ?? start;
    const from = token === "" && start === end ? Math.max(0, start - 1) : start;
    const next = expression.slice(0, from) + token + expression.slice(end);
    if (next.length > calculatorInputLimit) return;
    edit(next);
    requestAnimationFrame(() => input.current?.setSelectionRange(from + token.length, from + token.length));
  }

  function solve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setAnswer(calculateExpression(expression, answer, unit));
      setShowResult(true);
      setError("");
    } catch (failure) {
      setShowResult(false);
      setError(failure instanceof Error ? failure.message : "Check the expression and try again.");
    }
  }

  function changeUnit(next: AngleUnit) {
    setUnit(next);
    setShowResult(false);
    setError("");
  }

  return (
    <form className="oc-calculator" onSubmit={solve}>
      <div className="oc-calculator-settings" role="group" aria-label="Angle unit">
        <button type="button" aria-pressed={unit === "deg"} onClick={() => changeUnit("deg")}>Degrees</button>
        <button type="button" aria-pressed={unit === "rad"} onClick={() => changeUnit("rad")}>Radians</button>
      </div>
      <label className="oc-calculator-entry">
        <span>Expression</span>
        <input ref={input} value={expression} onChange={event => edit(event.target.value)}
          type="text" inputMode="text" autoComplete="off" autoCapitalize="none" spellCheck={false}
          maxLength={calculatorInputLimit} dir="ltr" />
      </label>
      <p className="oc-calculator-result" role="status" data-error={Boolean(error)}>
        {error || (showResult && answer !== null ? `Result ${Number(answer.toPrecision(13))}` : "Press Enter or = to calculate.")}
      </p>
      <div className="oc-calculator-keypad">
        {keys.map(([label, token, accessibleName]) => (
          <button type="button" key={token} aria-label={accessibleName}
            className={/^[×÷+−^]$/.test(token) ? "oc-workpad-operator" : undefined}
            onClick={() => token === "clear" ? edit("") : press(token === "delete" ? "" : token)}>
            {token === "delete" ? <Delete size={17} aria-hidden="true" /> : label}
          </button>
        ))}
        <button className="oc-workpad-equals" type="submit" aria-label="Calculate result">=</button>
      </div>
    </form>
  );
}

type WorkpadTab = "calculator" | "notes";

export function WorkpadDrawer({ questionKey, mentalMathOnly = false, canPin = false, available = true }: {
  questionKey: string; mentalMathOnly?: boolean; canPin?: boolean; available?: boolean;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<WorkpadTab>("calculator");
  const active = mentalMathOnly ? "notes" : tab;

  useEffect(() => {
    if (!available) dialog.current?.close();
  }, [available]);

  function switchTab(event: KeyboardEvent<HTMLButtonElement>) {
    if (mentalMathOnly || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? "calculator" : event.key === "End" ? "notes"
      : active === "calculator" ? "notes" : "calculator";
    setTab(next);
    document.getElementById(id + "-" + next)?.focus();
  }

  return (
    <>
      <button className="oc-workpad-trigger" data-outclass-workpad type="button" aria-haspopup="dialog"
        aria-controls={id} title={mentalMathOnly ? "Mental math check" : undefined}
        hidden={!available} onClick={() => dialog.current?.showModal()}>
        {mentalMathOnly ? <Pencil size={16} aria-hidden="true" /> : <Calculator size={16} aria-hidden="true" />}
        {mentalMathOnly ? "Notes" : "Calculator & Notes"}
      </button>
      <dialog ref={dialog} id={id} data-outclass-workpad className="oc-workpad-dialog" aria-labelledby={id + "-title"}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className="oc-workpad-panel">
          <header className="oc-workpad-header">
            <h2 id={id + "-title"}>Workpad</h2>
            <button type="button" aria-label="Close workpad" onClick={() => dialog.current?.close()}>
              <X size={21} aria-hidden="true" />
            </button>
          </header>
          <div className="oc-workpad-tabs" role="tablist" aria-label="Workpad tools">
            <button id={id + "-calculator"} type="button" role="tab" tabIndex={active === "calculator" ? 0 : -1}
              aria-controls={id + "-calculator-panel"} aria-selected={active === "calculator"} disabled={mentalMathOnly}
              title={mentalMathOnly ? "Mental math check" : undefined} onKeyDown={switchTab} onClick={() => setTab("calculator")}>
              <Calculator size={16} aria-hidden="true" /> Calculator
            </button>
            <button id={id + "-notes"} type="button" role="tab" tabIndex={active === "notes" ? 0 : -1}
              aria-controls={id + "-notes-panel"} aria-selected={active === "notes"} onKeyDown={switchTab} onClick={() => setTab("notes")}>
              <Pencil size={16} aria-hidden="true" /> Notes
            </button>
          </div>
          {mentalMathOnly && <p className="oc-workpad-mental">Calculator unavailable during this mental math check.</p>}
          <div id={id + "-calculator-panel"} role="tabpanel" aria-labelledby={id + "-calculator"} hidden={active !== "calculator"}>
            {!mentalMathOnly && <CalculatorPanel key={questionKey} />}
          </div>
          <div id={id + "-notes-panel"} role="tabpanel" aria-labelledby={id + "-notes"} hidden={active !== "notes"}>
            <Scratchpad questionKey={questionKey} canPin={canPin} />
          </div>
        </div>
      </dialog>
    </>
  );
}
