"use client";

import { OttoSpeechBubble } from "../otto/OttoSpeechBubble";
import { ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { TactileButton, TactileLink } from "../ui/TactileButton";

const attempts = [
  { color: "Blue", success: true }, { color: "Orange", success: true }, { color: "Blue", success: false },
  { color: "Orange", success: false }, { color: "Blue", success: true }, { color: "Orange", success: false },
];
const choices = ["2 out of 6", "2 out of 3", "3 out of 6"];

export function LandingBridge({ href }: { href: string }) {
  const [blueOnly, setBlueOnly] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const passed = answer === "2 out of 3";
  const visible = attempts.map((run, id) => ({ ...run, id })).filter(run => !blueOnly || run.color === "Blue");

  function filter(next: boolean) {
    if (next === blueOnly) return;
    setBlueOnly(next);
    setAnswer(null);
  }

  return (
    <div className="oc-landing-bridge-example">
      <h3>What’s the success rate for blue runs?</h3>
      <p>Six program runs produced the results below. Filter to the blue runs first.</p>
      <div className="oc-bridge-filter" role="group" aria-label="Filter program runs">
        <button type="button" aria-pressed={!blueOnly} onClick={() => filter(false)}>All 6 runs</button>
        <button type="button" aria-pressed={blueOnly} onClick={() => filter(true)}>Only blue runs</button>
      </div>
      <ol className="oc-bridge-runs" aria-label="Program results">
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map(({ color, success, id }) => (
            <motion.li key={id} layout={!reduce} className="oc-bridge-run"
              initial={reduce ? false : { opacity: .2, scale: .96 }} animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, scale: .94 }}
              transition={{ duration: reduce ? 0 : .19, ease: "easeOut" }}>
              <span className={color === "Blue" ? "oc-run-blue" : "oc-run-orange"} aria-hidden="true" />
              <span>{color}</span><strong>{success ? "Pass" : "Miss"}</strong>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      <p className="oc-bridge-count" aria-live="polite">{blueOnly ? "3 blue runs" : "6 total runs"}</p>
      <div className="oc-bridge-answers" role="group" aria-label="Success rate for blue runs">
        {choices.map(choice => <TactileButton key={choice} variant="secondary" disabled={!blueOnly || passed}
          aria-pressed={answer === choice} onClick={() => setAnswer(choice)}>{choice}</TactileButton>)}
      </div>
      <div className="oc-demo-outcome">
        <div role="status">{answer && <OttoSpeechBubble mood={passed ? "celebrating" : "encouraging"}>{passed
          ? "Two of the three blue runs passed. You just used a filter to find a conditional probability."
          : "Count only the blue runs. How many of those passed?"}</OttoSpeechBubble>}</div>
        {passed && <TactileLink href={href}>Map your own skills <ArrowRight size={17} aria-hidden="true" /></TactileLink>}
      </div>
    </div>
  );
}
