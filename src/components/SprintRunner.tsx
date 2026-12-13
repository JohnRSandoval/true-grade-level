"use client";

import { track } from "@/lib/outclass/analytics";

import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Timer } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { formatGradeEquivalent, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import type { OutclassSubjectId } from "@/lib/outclass/types";
import { CheckQuestion } from "./CheckQuestion";
import { postPilot } from "@/lib/pilot-client";
import type { SprintCommand, SprintProgress } from "@/lib/sprint/contract";
import { WorkpadDrawer } from "./outclass/tools/WorkpadDrawer";
import css from "./SprintRunner.module.css";

const savedCheckKey = "tgl:sprint-v2";
const grades = Array.from({ length: MAX_OUTCLASS_GRADE + 1 }, (_, grade) => grade);
const gradeGroups = [
  { title: "Elementary", start: 0, end: 5 },
  { title: "Middle school", start: 6, end: 8 },
  { title: "High school", start: 9, end: 12 },
  { title: "College", start: 13, end: 18 },
];

function rememberCheck(id: string | null) {
  try {
    if (id) sessionStorage.setItem(savedCheckKey, id);
    else sessionStorage.removeItem(savedCheckKey);
  } catch {
    // The check also works when browser storage is unavailable.
  }
}

const depths = [
  { mode: "quick", title: "Quick" },
  { mode: "detailed", title: "Detailed" },
  { mode: "focused", title: "One subject" },
] as const;

type Props = {
  challengeToken: string | null;
  attemptId?: string;
  subjects: readonly { id: OutclassSubjectId; title: string }[];
  initialSubject?: OutclassSubjectId;
};

export function SprintRunner({ challengeToken, attemptId, subjects, initialSubject }: Props) {
  const router = useRouter();
  const initial = subjects.find(subject => subject.id === initialSubject);
  const [mode, setMode] = useState<SprintProgress["mode"]>(initial ? "focused" : "quick");
  const [subject, setSubject] = useState<OutclassSubjectId | "">(initial?.id ?? "");
  const [grade, setGrade] = useState("");
  const [progress, setProgress] = useState<SprintProgress | null>(null);
  const [clock, setClock] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const pending = useRef(false);
  const currentSubject = useRef<OutclassSubjectId | undefined>(undefined);
  const receivedAt = useRef(Date.now());

  const send = useCallback(async (command: SprintCommand) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await postPilot("/api/sprint", command);
      const data = await response.json() as SprintProgress & { error?: string };
      if (response.status === 404 && command.action === "read" && !attemptId) {
        rememberCheck(null);
        return;
      }
      if ((!response.ok && response.status !== 409) || !data.id) {
        throw new Error(data.error ?? "The check could not save your progress. Try again.");
      }
      if (response.ok) {
        const step = { check_mode: data.mode, step_number: data.sampled };
        if (command.action === "start" && data.revision === 0) {
          track("check_start", { check_mode: data.mode, subject: command.subject ?? "all" });
        } else if ((command.action === "read" || command.action === "start") && !data.completed) {
          track("check_resume", step);
        } else if (command.action === "back") track("check_back", step);
        if (command.action === "answer") {
          track(command.choice === null ? "check_skip" : "check_answer", { ...step, subject: currentSubject.current });
          if (data.sampled === data.coreTotal) track("check_core_complete", step);
        }
        if (data.completed && (command.action === "answer" || command.action === "finish")) {
          track("check_complete", { check_mode: data.mode, question_count: data.sampled,
            duration_seconds: data.elapsedSeconds, method: command.action === "finish" ? "early" : "complete" });
        }
      }
      if (data.completed) {
        rememberCheck(null);
        setProgress(data);
        const comparison = challengeToken ? "?" + new URLSearchParams({ vs: challengeToken }) : "";
        router.replace(`/r/${data.id}${comparison}`);
        return;
      }
      currentSubject.current = subjects.find(item => item.title === data.question?.subjectTitle)?.id;
      rememberCheck(data.id);
      receivedAt.current = Date.now();
      setClock(current => Math.max(current, data.elapsedSeconds));
      setProgress(data);
      if (response.status === 409) setNotice("The check changed in another tab. Continue from this question.");
    } catch (failure) {
      track("check_error");
      setError(failure instanceof Error ? failure.message : "The check could not save your progress. Try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, [attemptId, challengeToken, router, subjects]);

  useEffect(() => {
    let id = attemptId;
    try {
      id ||= sessionStorage.getItem(savedCheckKey) ?? undefined;
    } catch {
      // Begin a new check when browser storage is unavailable.
    }
    if (id) {
      void send({ action: "read", attemptId: id }).finally(() => setRestoring(false));
    } else {
      setRestoring(false);
    }
  }, [attemptId, send]);

  useEffect(() => {
    if (!progress || progress.completed) return;
    const tick = () => {
      const elapsed = progress.elapsedSeconds + Math.floor((Date.now() - receivedAt.current) / 1000);
      setClock(current => Math.max(current, elapsed));
    };
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [progress]);

  const question = progress?.question;
  const pastCore = progress && progress.sampled >= progress.coreTotal;
  const remaining = progress ? progress.total - progress.sampled : 0;
  const ready = !!grade && (mode !== "focused" || !!subject) && !busy && !restoring;

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready) return;
    void send({ action: "start", grade: grade === "unknown" ? 9 : Number(grade), challengeToken, mode,
      ...(mode === "focused" && subject && { subject }) });
  }

  function answer(choice: number | null) {
    if (progress && question) {
      void send({ action: "answer", attemptId: progress.id, revision: progress.revision, questionId: question.id, choice });
    }
  }

  return (
    <section className="sprint-check">
      {!progress && (
        <div className="sprint-start oc-card">
          <div className="sprint-start-copy">
            <span className="tgl-eyebrow"><Timer size={18} aria-hidden="true" />Adaptive skill check · No time limit</span>
            <h1>Where should we start?</h1>
            {challengeToken && <p>Finish the check to compare your map with your friend’s.</p>}
            <form className={`sprint-start-form ${css.setup}`} onSubmit={start}>
              <fieldset className={css.depth} disabled={busy || restoring} aria-describedby="sprint-depth-help">
                <legend className="sr-only">Check depth</legend>
                <div className={css.choices}>
                  {depths.map(choice => <label key={choice.mode}>
                    <input type="radio" name="sprint-depth" value={choice.mode} checked={mode === choice.mode}
                      disabled={choice.mode === "focused" && !subjects.length}
                      onChange={() => { setMode(choice.mode); track("check_mode_select", { check_mode: choice.mode }); }} />
                    <span>{choice.title}</span>
                  </label>)}
                </div>
              </fieldset>
              <p id="sprint-depth-help" className={css.help} aria-live="polite">
                {mode === "focused" ? "Explore one subject in 6 questions. Up to 4 optional follow-ups can help narrow the estimate."
                  : mode === "detailed" ? `Explore more skills with ${subjects.length * 6} questions. That’s 6 per subject, plus up to 2 optional follow-ups each.`
                  : `Get a first estimate with ${subjects.length * 2} questions. That’s 2 per subject, plus 1 optional follow-up each.`}
              </p>
              {mode === "focused" && <>
                <label htmlFor="sprint-subject">Subject</label>
                <div className="sprint-select">
                  <select id="sprint-subject" required value={subject} disabled={busy || restoring}
                    onChange={event => setSubject(subjects.find(item => item.id === event.target.value)?.id ?? "")}>
                    <option value="">Choose a subject</option>
                    {subjects.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
                  </select>
                  <ChevronDown size={18} aria-hidden="true" />
                </div>
              </>}
              <label htmlFor="sprint-grade">Starting grade</label>
              <div className="sprint-select">
                <select id="sprint-grade" required value={grade} onChange={event => setGrade(event.target.value)}>
                  <option value="">Choose a grade or college year</option>
                  <option value="unknown">I’m not sure · Start at Grade 9</option>
                  {gradeGroups.map(group => (
                    <optgroup key={group.title} label={group.title}>
                      {grades.slice(group.start, group.end + 1).map(value => (
                        <option key={value} value={value}>{formatGradeEquivalent(value)}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <ChevronDown size={18} aria-hidden="true" />
              </div>
              <button className="oc-button oc-button--primary" disabled={!ready} type="submit">
                {restoring ? "Checking saved progress…" : busy ? "Starting…" : "Start check"}
                {!restoring && !busy && <ArrowRight aria-hidden="true" size={18} />}
              </button>
            </form>
            <p className="sprint-start-note">No account needed. You can skip questions. Your speed won’t affect your scores.</p>
          </div>
        </div>
      )}
      {progress && question && (
        <CheckQuestion id={question.id} subject={question.subjectTitle} prompt={question.prompt}
          options={question.options} sampled={progress.sampled} total={pastCore ? progress.total : progress.coreTotal} fixedLength={!pastCore}
          seconds={clock} busy={busy} onAnswer={answer} onSkip={() => answer(null)}
          onBack={() => void send({ action: "back", attemptId: progress.id, revision: progress.revision })}
          tools={question.mentalMathOnly
            ? <span className="sprint-mental">Mental math</span>
            : <WorkpadDrawer questionKey={question.id} available />}>
          {pastCore && <div className={`sprint-optional ${css.extra}`}>
            <p role="status">{progress.canFinish
              ? <>See your map now, or try {remaining === 1 ? "one more question" : `up to ${remaining} more questions`} to refine your estimate.</>
              : "Answer a question to finish your check. You can also go back."}</p>
            {progress.canFinish && <button type="button" className="oc-button oc-button--secondary" disabled={busy}
              onClick={() => void send({ action: "finish", attemptId: progress.id, revision: progress.revision })}>
              Finish and see my map <ArrowRight size={17} aria-hidden />
            </button>}
          </div>}
        </CheckQuestion>
      )}
      {progress?.completed && <p className="sprint-message" role="status">Loading your skill map…</p>}
      {error && <p className="sprint-message" role="alert">{error}</p>}
      {notice && <p className="sprint-message" role="status">{notice}</p>}
    </section>
  );
}
