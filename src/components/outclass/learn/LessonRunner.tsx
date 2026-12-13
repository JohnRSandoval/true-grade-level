"use client";

import { track } from "@/lib/outclass/analytics";

import { ArrowRight, Lightbulb, Zap } from "lucide-react";
import { subjectLabels } from "@/lib/outclass/subjects";
import type { OutclassSubjectId } from "@/lib/outclass/types";
import { AnswerReaction } from "./AnswerReaction";
import { StudyFigure } from "./StudyFigure";
import { parseNumberAnswer } from "@/lib/outclass/lessons/numbers";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useRef, useState, type FormEvent } from "react";
import type { LessonAction, LessonChoice, LessonSubmission, LessonView, RunFeedback } from "@/lib/outclass/lessons/contract";
import { WorkpadDrawer } from "../tools/WorkpadDrawer";
import { FlagItemButton } from "../ui/FlagItemButton";
import { ProgressBar } from "../ui/ProgressBar";
import { TactileButton, TactileLink } from "../ui/TactileButton";
import { CodeSandbox } from "../widgets/CodeSandbox";
import { StudioCritique } from "../widgets/StudioCritique";
import { MatrixChallenge, PlotChoices } from "../widgets/MatrixStudy";
import { OttoCelebration } from "../otto/OttoCelebration";
import { VisualBridge } from "../widgets/VisualBridge";

import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { OttoMascot } from "../otto/OttoMascot";

function ChoiceCheck({ choice, busy, onAnswer }: { choice: LessonChoice; busy: boolean; onAnswer: (answer: LessonSubmission) => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [shown, setShown] = useState(0);
  const [typed, setTyped] = useState("");
  const [solveFirst, setSolveFirst] = useState(choice.numberUnit !== undefined);
  const ready = solveFirst ? !!parseNumberAnswer(typed) : selected !== null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || busy) return;
    if (solveFirst) onAnswer({ kind: "number", value: typed });
    else if (selected !== null) onAnswer({ kind: "choice", index: selected });
  }

  return (
    <form className="oc-lesson-choice" onSubmit={submit}>
      <fieldset>
        <legend>{choice.prompt}</legend>
        {choice.exhibit && <StudyFigure exhibit={choice.exhibit} />}
        <PlotChoices question={choice} selected={selected} onSelect={setSelected} disabled={busy}>
        {solveFirst ? <>
          <label>
            <span>Your answer {choice.numberUnit && "(" + choice.numberUnit + ")"}</span>
            <input type="text" autoComplete="off" maxLength={32} required value={typed} disabled={busy}
              className="min-w-0 flex-1 border-b border-current" aria-describedby="oc-number-hint"
              onChange={event => setTyped(event.target.value)} />
          </label>
          <p id="oc-number-hint" className="oc-lesson-muted">Enter a number or use / for fractions. Leave off units.</p>
          <button className="oc-lesson-hint" type="button" disabled={busy} onClick={() => setSolveFirst(false)}>
            Show answer choices
          </button>
        </> : choice.options.map((option, index) => (
          <label key={index}>
            <input type="radio" name="lesson-choice" checked={selected === index}
              onChange={() => setSelected(index)} required disabled={busy} />
            <span className="oc-answer-key" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
            <span>{option}</span>
          </label>
        ))}
        </PlotChoices>
      </fieldset>
      {!!choice.hints.length && (
        <div className="oc-lesson-hints" aria-live="polite">
          {choice.hints.slice(0, shown).map((hint, index) => <p key={index}>{hint}</p>)}
          {shown < choice.hints.length && (
            <button className="oc-lesson-hint" type="button" onClick={() => { track("lesson_hint"); setShown(shown + 1); }}>
              <Lightbulb size={17} aria-hidden="true" /> {shown === 0 ? "Show hint" : "Show next hint"}
            </button>
          )}
        </div>
      )}
      <TactileButton type="submit" disabled={!ready || busy}>{busy ? "Checking…" : "Check my answer"} <ArrowRight size={18} aria-hidden="true" /></TactileButton>
    </form>
  );
}

type Props = {
  slug?: string;
  method?: readonly string[];
  skillId: string;
  subject: OutclassSubjectId;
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

export function LessonRunner({ slug, method, skillId, subject, brandedHost, title, source, dashboard, endpoint, studioEndpoint, flagEndpoint, initial, startingXp }: Props) {
  const [view, setView] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<RunFeedback | undefined>(initial?.feedback);
  const [busy, setBusy] = useState(false);
  const [sync, setSync] = useState<string | null>(null);
  const [award, setAward] = useState<{ id: number; title: string; message: string; kind: "milestone" | "recovery" }>();
  const pending = useRef(false);
  const reduceMotion = useReducedMotion();
  const stage = view?.stage ?? 0;

  // A new section mounts after the previous one finishes its exit animation.
  const stepHeading = useCallback((heading: HTMLHeadingElement | null) => {
    if (stage > 0 && heading) heading.focus();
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
        const result = data.feedback ?? data.view.feedback;
        setFeedback(result);
        if (response.ok && action.action === "start") track("lesson_start", { subject });
        if (response.ok && action.action === "submit" && data.view.version !== view?.version) {
          track(data.view.step.kind === "complete" ? "lesson_complete" : "lesson_step", { subject, step_number: stage });
          setAward(data.view.step.kind === "complete" ? { id: data.view.version, title: data.view.step.mastered ? "Skill mastered!" : "Lesson complete!",
            message: "You finished both transfer challenges.", kind: "milestone" }
            : result?.correct && feedback?.correct === false ? { id: data.view.version, title: "Back on track!",
              message: "You worked through a tricky step.", kind: "recovery" } : undefined);
        }
        if (response.status === 409) setSync("The lesson changed. Review the current step to continue.");
      } else {
        track("lesson_error");
        setError(data.error ?? "We couldn’t save that step. Try again.");
      }
    } catch {
      track("lesson_error");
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
  const matrix = slug === "math-linear-algebra" && step?.kind === "visual_bridge" && !step.puzzleOrder;
  const label = matrix ? "Plot the output" : stage === 5 ? "Lesson complete" : view?.activity?.title ?? (stage === 1 ? "Warm-up" : stage === 2 ? "Explore the connection"
    : stage === 3 || stage === 4 ? "Practice " + (stage - 2) : "Lesson overview");
  const progress = view?.activity && stage < 5 ? 100 * (view.activity.number - 1) / view.activity.total : [0, 0, 25, 50, 75, 100][stage] ?? 0;
  const material = step?.kind === "anchor" || step?.kind === "transfer" ? step.choice.prompt
    : matrix ? "Plot how each row of a diagonal matrix changes the coordinates of an input vector."
    : step?.kind === "visual_bridge" ? [step.concept, step.widget.instructions].join(" ")
    : step?.kind === "code_sandbox" ? [step.concept, step.exercise.instructions].join(" ")
    : step?.kind === "studio_critique" ? step.prompt : feedback?.message;
  const status = error || sync;

  return (
    <main className="oc-lesson">
      {award && <OttoCelebration key={award.id} title={award.title} message={award.message} kind={award.kind} />}
      <header className="oc-lesson-header">
        <div className="oc-lesson-toolbar">
          <span className="oc-lesson-subject"><span className="oc-subject-art" aria-hidden="true" data-subject={subject} />{subjectLabels[subject]}</span>
          <div className="oc-lesson-tools">
            {view && stage < 5 && <WorkpadDrawer key={view.runId} questionKey={String(view.version)} canPin
              mentalMathOnly={step?.kind === "anchor" || step?.kind === "transfer" ? step.choice.mentalMathOnly : undefined} />}
            <OttoCompanionDrawer brandedHost={brandedHost} skillId={skillId} title={title}
              stage={step?.kind === "complete" ? "result" : stage > 0 ? "practice" : "example"}
              correctCount={step?.kind === "complete" ? step.transferResults.filter(Boolean).length : undefined}
              totalCount={step?.kind === "complete" ? step.transferResults.length : undefined}
              material={[title, "Build on " + source, label, material].filter(Boolean).join(". ")} />
          </div>
        </div>
        <h1 className="oc-lesson-title">{title}</h1>
        {stage <= 1 && <p className="oc-lesson-source">Build on what you know about <strong>{source}</strong>.</p>}
        {view && <div className="oc-lesson-progress">
          <div>
            <span>{stage < 5 && <strong>Step {view.activity?.number ?? stage} of {view.activity?.total ?? 4} · </strong>}{label}</span>
            <span className="oc-nowrap"><Zap size={16} aria-hidden="true" /> {(view.xp ?? startingXp).toLocaleString("en-US")} XP</span>
          </div>
          <ProgressBar value={progress} label="Lesson progress" />
        </div>}
      </header>
      {feedback && !sync && <AnswerReaction key={String(view?.version) + ":" + feedback.correct} feedback={feedback} />}
      {status && <p className="oc-lesson-feedback" role={error ? "alert" : "status"}
        data-correct={sync ? undefined : feedback?.correct} data-error={Boolean(error)}>{status}</p>}
      <AnimatePresence initial={false} mode="wait">
        <motion.section key={stage} className="oc-lesson-panel" aria-label={label}
          initial={reduceMotion ? false : { opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }} exit={reduceMotion ? undefined : { opacity: 0, x: -6, transition: { duration: .055 } }}
          transition={{ duration: reduceMotion ? 0 : .125, ease: "easeOut" }}>
          <h2 className="sr-only" ref={stepHeading} tabIndex={-1}>{label}</h2>
          {!step && <div className="oc-lesson-widget oc-lesson-intro">
            <h2>What you’ll do</h2>
            <ol>
              <li>Warm up with a skill you already know.</li>
              <li>Explore how it connects to this lesson.</li>
              <li>Try two challenges on your own.</li>
            </ol>
            <TactileButton disabled={busy} onClick={() => void send({ action: "start" })}>
              {busy ? "Preparing lesson…" : "Start lesson"} <ArrowRight size={18} aria-hidden="true" />
            </TactileButton>
          </div>}
          {(step?.kind === "anchor" || step?.kind === "transfer") &&
            <ChoiceCheck key={view?.version} choice={step.choice} busy={busy} onAnswer={submit} />}
          {step?.kind === "code_sandbox" &&
            <p className="oc-lesson-source mb-4">{step.concept}</p>}
          {step?.kind === "visual_bridge" && (matrix
            ? <MatrixChallenge key={view?.version} busy={busy} onPass={points => void submit({ kind: "matrix", points })} />
            : <VisualBridge method={method} key={view?.version} step={step} busy={busy} showTitle={step.widget.title !== title}
              onPass={(mapping, visited) => void submit({ kind: "visual", mapping, visited })} />)}
          {step?.kind === "code_sandbox" &&
            <CodeSandbox exercise={step.exercise} title={step.title === title ? undefined : step.title} busy={busy}
              onPass={evidence => void submit({ kind: "sandbox", evidence })} />}
          {step?.kind === "studio_critique" && view &&
            <StudioCritique lessonId={view.runId} stage={step.stage} prompt={step.prompt} sample={step.sample}
              strengthHint={step.strengthHint} rubric={step.rubric} endpoint={studioEndpoint}
              onPassed={receiptId => submit({ kind: "studio", receiptId })} />}
          {step?.kind === "complete" && view && <div className="oc-lesson-widget">
            <OttoMascot mood={step.mastered ? "celebrating" : "encouraging"} size={92} />
            <h2>{step.mastered ? "Skill mastered" : "Lesson complete"}</h2>
            <p>{step.transferResults.filter(Boolean).length} of 2 challenges passed.</p>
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
