"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { formatGradeEquivalent, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { postPilot } from "@/lib/pilot-client";
import type { SprintCommand, SprintProgress } from "@/lib/sprint/contract";
import { WorkpadDrawer } from "./outclass/tools/WorkpadDrawer";
import "./sprint-runner.css";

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

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function SprintRunner({ challengeToken, attemptId }: { challengeToken: string | null; attemptId?: string }) {
  const router = useRouter();
  const [grade, setGrade] = useState("");
  const [progress, setProgress] = useState<SprintProgress | null>(null);
  const [clock, setClock] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const pending = useRef(false);
  const receivedAt = useRef(Date.now());
  const heading = useRef<HTMLHeadingElement>(null);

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
      if (data.completed) {
        rememberCheck(null);
        setProgress(data);
        const comparison = challengeToken ? "?" + new URLSearchParams({ vs: challengeToken }) : "";
        router.replace(`/r/${data.id}${comparison}`);
        return;
      }
      rememberCheck(data.id);
      receivedAt.current = Date.now();
      setClock(data.elapsedSeconds);
      setProgress(data);
      if (data.reset) setNotice("Your check restarted after 20 minutes of inactivity.");
      else if (response.status === 409) setNotice("The check changed in another tab. Continue from this question.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The check could not save your progress. Try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, [attemptId, challengeToken, router]);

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
    const timer = window.setInterval(() =>
      setClock(progress.elapsedSeconds + Math.floor((Date.now() - receivedAt.current) / 1000)), 1000);
    const expiry = window.setTimeout(() => void send({ action: "read", attemptId: progress.id }), progress.idleRemainingMs + 250);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(expiry);
    };
  }, [progress, send]);

  const question = progress?.question;
  useEffect(() => {
    if (question) heading.current?.focus({ preventScroll: true });
  }, [question]);

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (grade) void send({ action: "start", grade: grade === "unknown" ? 9 : Number(grade), challengeToken });
  }

  function answer(choice: number | null) {
    if (progress && question) {
      void send({ action: "answer", attemptId: progress.id, revision: progress.revision, questionId: question.id, choice });
    }
  }

  return (
    <section className="sprint-check">
      <Link className="sprint-brand" href="/outclass">Free tool by <strong>Outclass.</strong></Link>
      {!progress && (
        <div className="sprint-start">
          <h1>Free 3-minute check</h1>
          <p>See the grades you’re working at across Outclass subjects. Your starting grade helps pick the first questions.</p>
          {challengeToken && <p className="sprint-context">Finish the check to compare your map with your friend’s.</p>}
          <form className="sprint-start-form" onSubmit={start}>
            <label htmlFor="sprint-grade">Where should we start?</label>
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
            <button className="sprint-start-button" disabled={!grade || busy || restoring} type="submit">
              {restoring ? "Checking saved progress…" : busy ? "Starting…" : "Start the check"}
              {!restoring && !busy && <ArrowRight aria-hidden="true" size={17} />}
            </button>
          </form>
          <p className="sprint-start-note">No account needed. You can skip any question.</p>
        </div>
      )}
      {progress && question && (
        <div className="sprint-questions" aria-busy={busy}>
          <div className="sprint-check-top">
            <div>
              <h1>3-minute check</h1>
              <div className="sprint-check-meta">
                <span>Question {progress.sampled + 1}</span>
                <span className="sprint-clock" aria-label="Elapsed time"><Clock3 size={14} aria-hidden="true" />{formatTime(clock)}</span>
              </div>
            </div>
            <WorkpadDrawer questionKey={question.id} available={!question.mentalMathOnly} />
          </div>
          <div className="sprint-question-panel">
            <div className="sprint-subject">{question.subjectTitle}</div>
            <h2 ref={heading} tabIndex={-1}>{question.prompt}</h2>
            <div className="sprint-options" role="group" aria-label="Answer choices">
              {question.options.map((option, index) => (
                <button key={option} type="button" disabled={busy} onClick={() => answer(index)}>
                  <span aria-hidden="true">{String.fromCharCode(65 + index)}</span>{option}
                </button>
              ))}
            </div>
            <div className="sprint-actions">
              <button type="button" disabled={busy || !progress.sampled}
                onClick={() => void send({ action: "back", attemptId: progress.id, revision: progress.revision })}>
                <ArrowLeft size={16} aria-hidden="true" /> Back
              </button>
              <button type="button" disabled={busy} onClick={() => answer(null)}>Not sure / Skip</button>
            </div>
          </div>
        </div>
      )}
      {progress?.completed && <p role="status">Loading your skill map…</p>}
      {error && <p className="sprint-message" role="alert">{error}</p>}
      {notice && <p className="sprint-message" role="status">{notice}</p>}
    </section>
  );
}
