"use client";

import { PlotChoices } from "../widgets/MatrixStudy";
import { AnswerReaction } from "./AnswerReaction";
import { StudyFigure } from "./StudyFigure";
import type { RunFeedback } from "@/lib/outclass/lessons/contract";
import { practiceAfterCheck, type subjectCoverage } from "@/lib/outclass/learning-plan";
import { ArrowRight } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { outclassPath } from "@/lib/outclass/routing";
import { checkResultSchema, coverageCheckPath, skillCheckPath, type CheckQuestion, type CheckResult } from "@/lib/outclass/skill-check-contract";
import { WorkpadDrawer } from "../tools/WorkpadDrawer";
import { ProgressBar } from "../ui/ProgressBar";
import { TactileButton, TactileLink } from "../ui/TactileButton";

import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { OttoMascot } from "../otto/OttoMascot";

type PathSkill = Parameters<typeof practiceAfterCheck>[0][number];

function NextSkillLink({ id, brandedHost, passed, mapping }: { id: string; brandedHost: boolean; passed: boolean; mapping: boolean }) {
  const [coverage, setCoverage] = useState<ReturnType<typeof subjectCoverage>>();
  const [next, setNext] = useState<PathSkill>();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const path = "/mobile/skills" + (mapping ? "?after=" + encodeURIComponent(id) : "");
      const response = await fetch(outclassPath(path, brandedHost), { signal: controller.signal, cache: "no-store" });
      if (!response.ok) return;
      if (mapping) {
        const { coverage } = await response.json();
        if (!controller.signal.aborted) setCoverage(coverage);
        return;
      }
      const { skills }: { skills: PathSkill[] } = await response.json();
      const successor = practiceAfterCheck(skills, id, passed);
      if (!controller.signal.aborted) setNext(successor);
    }
    void load().catch(() => { /* The map and practice links still work offline. */ });
    return () => controller.abort();
  }, [id, brandedHost, passed, mapping]);
  if (mapping) return coverage ? <>
    <p role="status">{coverage.checked} of {coverage.total} skills checked directly · {coverage.gaps} {coverage.gaps === 1 ? "gap" : "gaps"}
      {coverage.checked === coverage.total ? ". You’ve checked every skill in this subject."
        : !coverage.next ? ". Review your foundations before going further." : ""}</p>
    {coverage.next && <TactileLink href={coverageCheckPath(coverage.next.id, brandedHost)} variant={passed ? "primary" : "secondary"}>
      Next check · {coverage.next.title} <ArrowRight size={18} aria-hidden="true" />
    </TactileLink>}
  </> : null;
  return next ? <TactileLink href={skillCheckPath(next.id, brandedHost, -1)}>{passed ? "Next skill" : "Review a foundation"} · {next.title} <ArrowRight size={17} /></TactileLink> : null;
}

export function SkillCheck({ mapping = false, skillId, brandedHost, title, day, questions, selection, initial, endpoint, map, practice, savedAnswers }: {
  mapping?: boolean;
  skillId: string;
  brandedHost: boolean;
  title: string;
  day: string;
  questions: CheckQuestion[];
  selection: string | null;
  initial: CheckResult | null;
  savedAnswers: number[];
  endpoint: string;
  map: string;
  practice: string;
}) {
  const [answers, setAnswers] = useState<number[]>(savedAnswers.slice(0, Math.max(0, questions.length - 1)));
  const [choice, setChoice] = useState<number | null>(savedAnswers[answers.length] ?? null);
  const [feedback, setFeedback] = useState<RunFeedback>();
  const [result, setResult] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const current = questions[answers.length];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || choice === null) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day, answers: [...answers, choice], selection, checkpoint: true }),
      });
      const body = await response.json();
      if (response.ok && body.feedback) {
        setChoice(body.feedback.choice);
        setFeedback(body.feedback);
        return;
      }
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

  const passed = !!result && result.correctCount === result.totalCount;
  return (
    <>
      <div className="oc-check-header">
        <a className="oc-inline-link" href={map}>Back to skill map</a>
        <WorkpadDrawer questionKey={`map-check:${title}:${answers.length}`}
          mentalMathOnly={current?.mentalMathOnly} available={Boolean(current && !result)} />
      </div>
      <div className="oc-check-body">
      <p className="oc-check-kicker">{mapping ? "Subject mapping · Skill check" : "Skill check"}</p>
      <h1>{title}</h1>
      <OttoCompanionDrawer brandedHost={brandedHost} skillId={skillId} stage={result ? "result" : "practice"} title={title}
        correctCount={result?.correctCount} totalCount={result?.totalCount} material={result ? questions.slice(0, answers.length).map((q, i) => q.prompt + " — Learner chose: " + q.options[answers[i]]).join("\n") || title : current?.prompt} />
      {result ? <>
        <OttoMascot mood={passed ? "celebrating" : "encouraging"} size={80} />
        <p role="status">{passed ? "You’ve mastered this skill. You can see it on your skill map."
          : result.correctCount + " of " + result.totalCount + " correct. Your map now shows what to revisit."}</p>
        {!!result.misses?.length && <section><h2>What to revisit</h2><ul>{result.misses.map(m => <li key={m.prompt}>{m.prompt}<br /><strong>{m.answer}</strong></li>)}</ul></section>}
        {result.xpAwarded !== undefined && result.xpAwarded > 0 && <p>+{result.xpAwarded} XP for this check</p>}
        <div className="oc-check-actions">
          <NextSkillLink mapping={mapping} passed={passed} id={skillId} brandedHost={brandedHost} />
          <TactileLink href={passed ? map : practice}>{passed ? "Back to skill map" : "Practice this skill"} <ArrowRight size={18} aria-hidden="true" /></TactileLink>
          {!passed && <TactileLink href={map} variant="secondary">Back to skill map</TactileLink>}
        </div>
      </> : current ? <>
        {current.mentalMathOnly && <span className="oc-mental-tag">Mental math only</span>}
        <div className="oc-check-progress">
          <span>Question {answers.length + 1} of {questions.length}</span>
          <ProgressBar label="Skill check progress" value={100 * answers.length / questions.length} />
        </div>
        <form className="oc-check-answers" onSubmit={submit}>
          <fieldset key={answers.length}>
            <legend>{current.prompt}</legend>
            {current.exhibit && <StudyFigure exhibit={current.exhibit} />}
            <PlotChoices question={current} selected={choice} onSelect={setChoice} disabled={busy || !!feedback}>
            {current.options.map((option, index) => <label key={index}>
              <input type="radio" name="skill-question" checked={choice === index}
                onChange={() => setChoice(index)} disabled={busy || !!feedback} />
              <span className="oc-answer-key" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
              <span>{option}</span>
            </label>)}
            </PlotChoices>
          </fieldset>
          {error && <p role="alert">{error}</p>}
          {feedback && <AnswerReaction key={answers.length} feedback={feedback} />}
          {feedback ? <TactileButton type="button" onClick={() => {
            setAnswers([...answers, choice!]); setChoice(null); setFeedback(undefined);
          }}>Continue <ArrowRight size={18} /></TactileButton> : <TactileButton type="submit" disabled={choice === null || busy}>
            {answers.length === questions.length - 1 ? "Finish check" : "Check my answer"} <ArrowRight size={18} aria-hidden="true" />
          </TactileButton>}
        </form>
      </> : <p>Questions are temporarily unavailable. You can still <a className="oc-inline-link" href={practice}>practice this skill</a>.</p>}
      </div>
    </>
  );
}
