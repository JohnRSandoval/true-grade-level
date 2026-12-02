"use client";

import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { TactileLink } from "../ui/TactileButton";

const attempts = [
  { color: "Blue", success: true }, { color: "Orange", success: true }, { color: "Blue", success: false },
  { color: "Orange", success: false }, { color: "Blue", success: true }, { color: "Orange", success: false },
];
const choices = ["2 out of 6", "2 out of 3", "3 out of 6"];

export function LandingBridge({ href }: { href: string }) {
  const [blueOnly, setBlueOnly] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const passed = answer === "2 out of 3";
  return (
    <div className="oc-landing-bridge-example">
      <h3>What’s the success rate for blue runs?</h3>
      <p>Six program runs produced the results below. Filter to the blue runs first.</p>
      <label className="oc-bridge-filter">
        <input type="checkbox" checked={blueOnly} onChange={event => {
          setBlueOnly(event.target.checked);
          setAnswer(null);
        }} />
        Only blue runs
      </label>
      <ol className="oc-bridge-runs" aria-label="Program results">
        {attempts.map(({ color, success }, index) => (
          <li key={index} hidden={blueOnly && color !== "Blue"}>
            <span className={color === "Blue" ? "oc-run-blue" : "oc-run-orange"} aria-hidden="true" />
            <span>{color}</span><strong>{success ? "Pass" : "Miss"}</strong>
          </li>
        ))}
      </ol>
      <p className="oc-bridge-count" aria-live="polite">{blueOnly ? "3 blue runs" : "6 total runs"}</p>
      <div className="oc-bridge-answers" role="group" aria-label="Success rate for blue runs">
        {choices.map(choice => <button key={choice} type="button" disabled={!blueOnly || passed}
          aria-pressed={answer === choice} onClick={() => setAnswer(choice)}>{choice}</button>)}
      </div>
      <div className="oc-demo-outcome">
        <p role="status" data-passed={passed || undefined}>{passed ? <>
          <Check size={18} aria-hidden="true" /> Two of the three blue runs passed. You just used a filter to find a conditional probability.
        </> : answer ? "Count only the blue runs. How many of those passed?" : ""}</p>
        {passed && <TactileLink href={href}>Map your own 6 subjects <ArrowRight size={17} aria-hidden="true" /></TactileLink>}
      </div>
    </div>
  );
}
