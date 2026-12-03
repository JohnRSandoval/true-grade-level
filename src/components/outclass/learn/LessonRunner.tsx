"use client";

import { AnswerReaction } from "./AnswerReaction";
import { StudyFigure } from "./StudyFigure";
import type { StudyExhibit } from "@/lib/outclass/study-exhibits";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { LessonAction, LessonSubmission, LessonView, RunFeedback } from "@/lib/outclass/lessons/contract";
import { WorkpadDrawer } from "../tools/WorkpadDrawer";
import { FlagItemButton } from "../ui/FlagItemButton";
import { ProgressBar } from "../ui/ProgressBar";
import { TactileButton, TactileLink } from "../ui/TactileButton";
import { CodeSandbox } from "../widgets/CodeSandbox";
import { StudioCritique } from "../widgets/StudioCritique";
import { VisualBridge } from "../widgets/VisualBridge";

import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { OttoMascot } from "../otto/OttoMascot";

type Choice = { prompt: string; options: string[]; hints: string[]; exhibit?: StudyExhibit };

function ChoiceCheck({ choice, busy, onChoose }: { choice: Choice; busy: boolean; onChoose: (index: number) => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [shown, setShown] = useState(0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selected !== null && !busy) onChoose(selected);
  }

  return (
    <form className="oc-lesson-choice" onSubmit={submit}>
      <fieldset>
        <legend>{choice.prompt}</legend>
        {choice.exhibit && <StudyFigure exhibit={choice.exhibit} />}
        {choice.options.map((option, index) => (
          <label key={option}>
            <input type="radio" name="lesson-choice" checked={selected === index}
              onChange={() => setSelected(index)} required />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
      {!!choice.hints.length && (
        <div className="oc-lesson-hints">
          {choice.hints.slice(0, shown).map((hint, index) => <p key={index}>{hint}</p>)}
          {shown < choice.hints.length && (
            <button className="oc-lesson-hint" type="button" onClick={() => setShown(shown + 1)}>
              {shown === 0 ? "Show hint" : "Show next hint"}
            </button>
          )}
        </div>
      )}
      <TactileButton type="submit" disabled={selected === null || busy}>Check my answer</TactileButton>
    </form>
  );
}

type Props = {
  skillId: string;
  brandedHost: boolean;
  title: string;
  source: string;
  dashboard: string;
  endpoint: string;
  studioEndpoint: string;
  flagEndpoint: string;
  initial: LessonView | null;
  startingXp: number;
};

export function LessonRunner({ skillId, brandedHost, title, source, dashboard, endpoint, studioEndpoint, flagEndpoint, initial, startingXp }: Props) {
  const [view, setView] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<RunFeedback | undefined>(initial?.feedback);
  const [busy, setBusy] = useState(false);
  const [sync, setSync] = useState<string | null>(null);
  const pending = useRef(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const reduceMotion = useReducedMotion();
  const stage = view?.stage ?? 0;

  useEffect(() => {
    if (stage > 0) stepHeading.current?.focus();
  }, [stage, view?.version]);

  async function send(action: LessonAction) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    setSync(null);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action),
      });
      const data = await response.json().catch(() => ({})) as {
        view?: LessonView; feedback?: RunFeedback; error?: string;
      };
      if (data.view && (response.ok || response.status === 409)) {
        setView(data.view);
        setFeedback(data.feedback ?? data.view.feedback);
        if (response.status === 409) setSync("The lesson changed. Review the current step to continue.");
      } else {
        setError(data.error ?? "We couldn’t save that step. Try again.");
      }
    } catch {
      setError("We couldn’t save that step. Check your connection and try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function submit(submission: LessonSubmission) {
    if (view) return send({ action: "submit", runId: view.runId, version: view.version, submission });
  }

  const step = view?.step;
  const label = view?.activity?.title ?? (stage === 1 ? "Anchor" : stage === 2 ? "Interactive bridge"
    : stage === 3 || stage === 4 ? "Transfer " + (stage - 2) + " of 2"
      : stage === 5 ? "Lesson complete" : "Ready to begin");
  const progress = view?.activity && stage < 5 ? 100 * (view.activity.number - 1) / view.activity.total : [0, 0, 25, 50, 75, 100][stage] ?? 0;
  const status = error || sync;

  return (
    <main className="oc-lesson">
      {feedback && !sync && <AnswerReaction key={String(view?.version) + ":" + feedback.correct} feedback={feedback} />}
      <div className="oc-lesson-toolbar">
        <a className="oc-inline-link" href={dashboard}>Back to dashboard</a>
        {view && stage < 5 && <WorkpadDrawer key={view.runId} questionKey={String(view.version)} canPin
          mentalMathOnly={step?.kind === "anchor" || step?.kind === "transfer" ? step.choice.mentalMathOnly : undefined} />}
      </div>
      <OttoCompanionDrawer brandedHost={brandedHost} skillId={skillId} title={title}
        stage={step?.kind === "complete" || feedback?.correct === false ? "result" : stage > 0 ? "practice" : "example"}
        correctCount={step?.kind === "complete" ? step.transferResults.filter(Boolean).length : undefined}
        material={[title, "Build on " + source, step?.kind === "anchor" || step?.kind === "transfer" ? step.choice.prompt : undefined, feedback?.message].filter(Boolean).join(". ")} />
      <h1 className="oc-lesson-title">{title}</h1>
      {stage <= 1 ? <p className="oc-lesson-source oc-lesson-connection">
        Use your strength in <strong>{source}</strong> to learn <strong>{title}</strong>.
      </p> : <p className="oc-lesson-source">Build on {source}.</p>}
      <div className="oc-lesson-progress">
        <div><span>{label}</span><span className="oc-nowrap">{view?.xp ?? startingXp} XP</span></div>
        <ProgressBar value={progress} label="Lesson progress" />
      </div>
      {feedback?.correct === false && step?.kind !== "complete" && <OttoMascot mood="encouraging" size={66} />}
      {status && <p className="oc-lesson-feedback" role={error ? "alert" : "status"}
        data-correct={sync ? undefined : feedback?.correct} data-error={Boolean(error)}>{status}</p>}
      <AnimatePresence initial={false} mode="wait">
        <motion.section key={stage} className="oc-lesson-panel" aria-label={label}
          initial={reduceMotion ? false : { opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }} exit={reduceMotion ? undefined : { opacity: 0, x: -6, transition: { duration: .055 } }}
          transition={{ duration: reduceMotion ? 0 : .125, ease: "easeOut" }}>
          <h2 className="sr-only" ref={stepHeading} tabIndex={-1}>{label}</h2>
          {!step && <div className="oc-lesson-widget">
            <p>Warm up with a skill you know, explore the connection, then try it in two transfer challenges.</p>
            <TactileButton disabled={busy} onClick={() => void send({ action: "start" })}>
              {busy ? "Preparing lesson…" : "Start lesson"}
            </TactileButton>
          </div>}
          {(step?.kind === "anchor" || step?.kind === "transfer") &&
            <ChoiceCheck key={view?.version} choice={step.choice} busy={busy}
              onChoose={index => void submit({ kind: "choice", index })} />}
          {(step?.kind === "visual_bridge" || step?.kind === "code_sandbox") &&
            <p className="oc-lesson-source mb-4">{step.concept}</p>}
          {step?.kind === "visual_bridge" &&
            <VisualBridge step={step} busy={busy} showTitle={step.widget.title !== title}
              onPass={(mapping, visited) => void submit({ kind: "visual", mapping, visited })} />}
          {step?.kind === "code_sandbox" &&
            <CodeSandbox exercise={step.exercise} title={step.title === title ? undefined : step.title} busy={busy}
              onPass={evidence => void submit({ kind: "sandbox", evidence })} />}
          {step?.kind === "studio_critique" && view &&
            <StudioCritique lessonId={view.runId} stage={step.stage} prompt={step.prompt} sample={step.sample}
              strengthHint={step.strengthHint} rubric={step.rubric} endpoint={studioEndpoint}
              onPassed={receiptId => submit({ kind: "studio", receiptId })} />}
          {step?.kind === "complete" && view && <div className="oc-lesson-widget">
            <OttoMascot mood={step.mastered ? "celebrating" : "encouraging"} size={92} />
            <h2>{step.mastered ? "Skill mastered" : "Transfer complete"}</h2>
            <p>{step.transferResults.filter(Boolean).length} of 2 transfer checks passed.</p>
            <div className="oc-lesson-actions">
              <TactileLink href={dashboard + "?" + new URLSearchParams({ progress: "lesson:" + view.runId })}>
                See progress
              </TactileLink>
              {!step.mastered && (
                <TactileButton variant="secondary" disabled={busy} onClick={() => void send({ action: "start", restart: true })}>
                  Practice again
                </TactileButton>
              )}
            </div>
          </div>}
          {view?.itemId && <div className="oc-lesson-flag">
            <FlagItemButton endpoint={flagEndpoint}
              target={{ context: "lesson", itemId: view.itemId, activityId: view.runId, stage }} />
          </div>}
        </motion.section>
      </AnimatePresence>
    </main>
  );
}
