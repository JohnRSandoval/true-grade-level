"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import type { WorkedSkillExample } from "@/lib/outclass/skill-check-contract";
import type { StudyExhibit } from "@/lib/outclass/study-exhibits";
import { SequenceBoard } from "../widgets/SequenceBoard";
import { StudyFigure } from "./StudyFigure";
import { WorkpadDrawer } from "../tools/WorkpadDrawer";
import { ProgressBar } from "../ui/ProgressBar";
import { TactileButton, TactileLink } from "../ui/TactileButton";

import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { OttoMascot } from "../otto/OttoMascot";

export function SkillPractice({ order, rehearsal, skillId, brandedHost, title, steps, focus, check, map, example }: {
  order: number[];
  rehearsal?: { prompt: string; answer: string; hint?: string; explanation: string; exhibit?: StudyExhibit };
  skillId: string;
  brandedHost: boolean;
  title: string;
  steps: readonly string[];
  focus: number | null;
  check: string;
  map: string;
  example: WorkedSkillExample | null;
}) {
  const path = focus === null ? steps : steps.slice(focus, focus + 1);
  const [active, setActive] = useState(0);
  const [attempt, setAttempt] = useState("");
  const [showWork, setShowWork] = useState(false);
  const [sequenceHint, setSequenceHint] = useState("");
  const step = path[active];
  const rebuild = !step && focus === null && active === path.length;
  const solve = !step && !rebuild && !showWork && rehearsal;
  const material = step ? [step, example?.prompt, example?.explanation].filter(Boolean).join(". ")
    : rebuild ? "Rebuild the strategy from the steps in order."
    : solve ? rehearsal?.prompt : rehearsal?.explanation;
  return (
    <>
      <div className="oc-check-header">
        <a className="oc-inline-link" href={map}>Back to skill map</a>
        <WorkpadDrawer questionKey={`map-practice:${title}:${active}`} canPin available={Boolean(step || solve)} />
      </div>
      <div className="oc-check-body">
      <p className="oc-check-kicker">Guided practice</p>
      <h1>{title}</h1>
      <OttoCompanionDrawer brandedHost={brandedHost} skillId={skillId} title={title} stage={step ? "example" : solve || rebuild ? "practice" : "result"} material={material} />
      {step ? <>
        <p>{focus === null ? "Build up the skill step by step. Use a fresh example you can explain."
          : "Work on this part of the skill with an example of your own."}</p>
        <div className="oc-check-progress">
          <span>Step {active + 1} of {path.length}</span>
          <ProgressBar label="Practice progress" value={active / path.length * 100} />
        </div>
        {example && <details className="oc-practice-example" open={active === 0}>
          <summary>Worked example: {example.skill}</summary>
          <p>{example.prompt}</p>
          <strong>{example.answer}</strong>
          <p>{example.explanation}</p>
        </details>}
        <section className="oc-foundation-step" aria-live="polite">
          <h2>{step}</h2>
          <p>Try the step with a new example of your own. Use Notes to write your reasoning, then change one detail and see what changes in your answer.</p>
        </section>
        <div className="oc-check-actions">
          {active > 0 && <TactileButton onClick={() => setActive(active - 1)} variant="secondary">
            <ArrowLeft size={18} aria-hidden="true" /> Previous step
          </TactileButton>}
          <TactileButton onClick={() => setActive(active + 1)}>
            {active + 1 < path.length ? "Next step" : focus === null ? "Rebuild the method" : rehearsal ? "Try an example" : "Finish practice"} <ArrowRight size={18} aria-hidden="true" />
          </TactileButton>
        </div>
      </> : rebuild ? <>
        <SequenceBoard title="Rebuild the method" busy={false} order={order}
          pairs={steps.map((observation, id) => ({ observation, id, cue: ["Start", "Apply", "Check"][id], value: id + 1 }))}
          onPass={sequence => {
            const miss = sequence.findIndex((value, i) => value !== i);
            if (miss < 0) setActive(active + 1);
            else setSequenceHint("Revisit step " + (miss + 1) + ". Think about when to do this part — " + steps[miss] + ".");
          }} />
        {sequenceHint && <p role="status">{sequenceHint}</p>}
        <button type="button" className="oc-inline-link" onClick={() => { setActive(0); setSequenceHint(""); }}>Review the steps</button>
      </> : solve && rehearsal ? <>
        <h2>Try it on your own</h2>
        <label htmlFor="oc-practice-idea">{rehearsal.prompt}</label>
        {rehearsal.exhibit && <StudyFigure exhibit={rehearsal.exhibit} />}
        <textarea id="oc-practice-idea" rows={3} value={attempt} maxLength={800}
          placeholder="Write your answer or the first step you would take." onChange={event => setAttempt(event.target.value)} />
        <p>This note stays on this page. Compare your reasoning with the worked example.</p>
        {rehearsal.hint && <details className="oc-practice-example"><summary>Show hint</summary><p>{rehearsal.hint}</p></details>}
        <TactileButton onClick={() => setShowWork(true)} disabled={!attempt.trim()}>Compare my work</TactileButton>
      </> : <>
        {showWork && rehearsal && <section className="oc-foundation-step">
          <h2>Your approach</h2><p>{attempt}</p><h2>Worked example</h2>
          <p><strong>{rehearsal.answer}</strong></p><p>{rehearsal.explanation}</p>
        </section>}
        <OttoMascot mood="celebrating" size={74} />
        <h2>Practice complete</h2>
        <p>Check your understanding or view today’s result.</p>
        <TactileLink href={check}>Open skill check <ArrowRight size={18} aria-hidden="true" /></TactileLink>
      </>}
      </div>
    </>
  );
}
