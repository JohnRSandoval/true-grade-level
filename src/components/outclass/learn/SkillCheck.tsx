"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { outclassPath } from "@/lib/outclass/routing";
import { checkResultSchema, skillCheckPath, type CheckQuestion, type CheckResult } from "@/lib/outclass/skill-check-contract";
import { WorkpadDrawer } from "../tools/WorkpadDrawer";
import { ProgressBar } from "../ui/ProgressBar";
import { TactileButton, TactileLink } from "../ui/TactileButton";

import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { OttoMascot } from "../otto/OttoMascot";

type PathSkill = { id: string; title: string; status: string; subject_id: string; prerequisite_ids: string[] };

function NextSkillLink({ id, brandedHost }: { id: string; brandedHost: boolean }) {
  const [next, setNext] = useState<PathSkill>();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const response = await fetch(outclassPath("/mobile/skills", brandedHost), { signal: controller.signal, cache: "no-store" });
      if (!response.ok) return;
      const { skills }: { skills: PathSkill[] } = await response.json();
      const index = skills.findIndex(skill => skill.id === id);
      if (index < 0) return;
      const candidates = skills.filter(skill => skill.id !== id && skill.status !== "mastered");
      const sameSubject = (skill: PathSkill) => skill.subject_id === skills[index].subject_id && skill.status !== "mastered";
      const successor = candidates.find(skill => skill.prerequisite_ids?.includes(id)) ?? skills.slice(index + 1).find(sameSubject)
        ?? candidates.find(sameSubject) ?? candidates[0];
      if (!controller.signal.aborted) setNext(successor);
    }
    void load().catch(() => { /* The map and practice links still work offline. */ });
    return () => controller.abort();
  }, [id, brandedHost]);
  return next ? <TactileLink href={skillCheckPath(next.id, brandedHost, -1)}>Next skill · {next.title} <ArrowRight size={17} /></TactileLink> : null;
}

export function SkillCheck({ skillId, brandedHost, title, day, questions, selection, initial, endpoint, map, practice }: {
  skillId: string;
  brandedHost: boolean;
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
      setAnswers([...answers, choice]);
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
      <OttoCompanionDrawer brandedHost={brandedHost} skillId={skillId} stage={result ? "result" : "practice"} title={title}
        correctCount={result?.correctCount} material={result ? questions.slice(0, answers.length).map((q, i) => q.prompt + " — Learner chose: " + q.options[answers[i]]).join("\n") || title : current?.prompt} />
      {result ? <>
        <OttoMascot mood={passed ? "celebrating" : "encouraging"} size={80} />
        <p role="status">{passed ? "Skill verified. It now appears as directly mastered on your Map."
          : result.correctCount + " of 2 correct. Practice the skill and try again after the daily reset."}</p>
        {result.xpAwarded !== undefined && result.xpAwarded > 0 && <p>+{result.xpAwarded} XP for this check</p>}
        <div className="oc-check-actions">
          <NextSkillLink id={skillId} brandedHost={brandedHost} />
          <TactileLink href={passed ? map : practice}>{passed ? "Back to Map" : "Practice this skill"} <ArrowRight size={18} aria-hidden="true" /></TactileLink>
          {!passed && <TactileLink href={map} variant="secondary">Back to Map</TactileLink>}
        </div>
      </> : current ? <>
        {current.mentalMathOnly && <span className="oc-mental-tag">Mental math only</span>}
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
