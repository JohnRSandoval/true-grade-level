"use client";

import { ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { checkResultSchema, type CheckQuestion, type CheckResult } from "@/lib/outclass/skill-check-contract";
import { WorkpadDrawer } from "../tools/WorkpadDrawer";
import { ProgressBar } from "../ui/ProgressBar";
import { TactileButton, TactileLink } from "../ui/TactileButton";

export function SkillCheck({ title, day, questions, selection, initial, endpoint, map, practice }: {
  title: string;
  day: string;
  questions: CheckQuestion[];
  selection: string | null;
  initial: CheckResult | null;
  endpoint: string;
  map: string;
  practice: string;
}) {
  const [answers, setAnswers] = useState<number[]>([]);
  const [choice, setChoice] = useState<number | null>(null);
  const [result, setResult] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const current = questions[answers.length];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || choice === null) return;
    if (answers.length === 0) {
      setAnswers([choice]);
      setChoice(null);
      return;
    }

    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day, answers: [...answers, choice], selection }),
      });
      const body = await response.json();
      const saved = checkResultSchema.safeParse(body.result).data;
      if (!response.ok || !saved) {
        throw new Error(typeof body.error === "string" ? body.error : "Couldn’t save this check. Try again.");
      }
      setResult(saved);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t save this check. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const passed = result?.correctCount === 2;
  return (
    <>
      <div className="oc-check-header">
        <a className="oc-inline-link" href={map}>Back to Map</a>
        <WorkpadDrawer questionKey={`map-check:${title}:${answers.length}`}
          mentalMathOnly={current?.mentalMathOnly} available={Boolean(current && !result)} />
      </div>
      <div className="oc-check-body">
      <p className="oc-check-kicker">Quick Verify · About 1 minute</p>
      <h1>{title}</h1>
      {result ? <>
        <p role="status">{passed ? "Skill verified. It now appears as directly mastered on your Map."
          : result.correctCount + " of 2 correct. Practice the skill and try again after the daily reset."}</p>
        <div className="oc-check-actions">
          <TactileLink href={passed ? map : practice}>{passed ? "Back to Map" : "Practice this skill"} <ArrowRight size={18} aria-hidden="true" /></TactileLink>
          {!passed && <TactileLink href={map} variant="secondary">Back to Map</TactileLink>}
        </div>
      </> : current ? <>
        <p>Answer both questions correctly to verify this skill.</p>
        <div className="oc-check-progress">
          <span>Question {answers.length + 1} of 2</span>
          <ProgressBar label="Quick Verify progress" value={answers.length * 50} />
        </div>
        <form className="oc-check-answers" onSubmit={submit}>
          <fieldset key={answers.length}>
            <legend>{current.prompt}</legend>
            {current.options.map((option, index) => <label key={option}>
              <input type="radio" name="skill-question" checked={choice === index}
                onChange={() => setChoice(index)} disabled={busy} />
              <span>{option}</span>
            </label>)}
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <TactileButton type="submit" disabled={choice === null || busy}>
            {answers.length ? "Verify skill" : "Next question"} <ArrowRight size={18} aria-hidden="true" />
          </TactileButton>
        </form>
      </> : <p>Questions are temporarily unavailable. You can still <a className="oc-inline-link" href={practice}>practice this skill</a>.</p>}
      </div>
    </>
  );
}
