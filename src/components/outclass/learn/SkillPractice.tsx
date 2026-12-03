"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import type { WorkedSkillExample } from "@/lib/outclass/skill-check-contract";
import { WorkpadDrawer } from "../tools/WorkpadDrawer";
import { ProgressBar } from "../ui/ProgressBar";
import { TactileButton, TactileLink } from "../ui/TactileButton";

import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { OttoMascot } from "../otto/OttoMascot";

export function SkillPractice({ skillId, brandedHost, title, steps, focus, check, map, example }: {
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
  const step = path[active];
  return (
    <>
      <div className="oc-check-header">
        <a className="oc-inline-link" href={map}>Back to Map</a>
        <WorkpadDrawer questionKey={`map-practice:${title}:${active}`} canPin available={Boolean(step)} />
      </div>
      <div className="oc-check-body">
      <p className="oc-check-kicker">Practice bridge</p>
      <h1>{title}</h1>
      <OttoCompanionDrawer brandedHost={brandedHost} skillId={skillId} title={title} stage={step ? "example" : "result"} material={[step, example?.prompt, example?.explanation].filter(Boolean).join(". ")} />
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
            {active + 1 === path.length ? "Finish practice" : "Next step"} <ArrowRight size={18} aria-hidden="true" />
          </TactileButton>
        </div>
      </> : <>
        <OttoMascot mood="celebrating" size={74} />
        <h2>Practice complete</h2>
        <p>Open Quick Verify to check this skill or view today’s result.</p>
        <TactileLink href={check}>Quick Verify <ArrowRight size={18} aria-hidden="true" /></TactileLink>
      </>}
      </div>
    </>
  );
}
