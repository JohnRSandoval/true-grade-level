"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Timer } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { formatGradeEquivalent, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { CheckQuestion } from "./CheckQuestion";
import { postPilot } from "@/lib/pilot-client";
import type { SprintCommand, SprintProgress } from "@/lib/sprint/contract";
import { WorkpadDrawer } from "./outclass/tools/WorkpadDrawer";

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
      setClock(current => Math.max(current, data.elapsedSeconds));
      setProgress(data);
      if (response.status === 409) setNotice("The check changed in another tab. Continue from this question.");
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
      {!progress && (
        <div className="sprint-start oc-card">
          <div className="sprint-start-copy">
            <span className="tgl-eyebrow"><Timer size={18} aria-hidden="true" />Adaptive skill check · No time limit</span>
            <h1>Where should we start?</h1>
            <p>Choose your starting grade. Try two questions per subject at your own pace, then finish or try an extra question in each subject.</p>
            {challengeToken && <p>Finish the check to compare your map with your friend’s.</p>}
            <form className="sprint-start-form" onSubmit={start}>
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
              <button className="oc-button oc-button--primary" disabled={!grade || busy || restoring} type="submit">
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
          options={question.options} sampled={progress.sampled} total={progress.total} fixedLength
          seconds={clock} busy={busy} onAnswer={answer} onSkip={() => answer(null)}
          onBack={() => void send({ action: "back", attemptId: progress.id, revision: progress.revision })}
          tools={question.mentalMathOnly
            ? <span className="sprint-mental">Mental math</span>
            : <WorkpadDrawer questionKey={question.id} available />}>
          {progress.canFinish && <div className="sprint-optional">
            <p>You can see your map now or answer the remaining questions for a closer estimate.</p>
            <button type="button" className="oc-button oc-button--secondary" disabled={busy}
              onClick={() => void send({ action: "finish", attemptId: progress.id, revision: progress.revision })}>
              Finish and see my map <ArrowRight size={17} aria-hidden />
            </button>
          </div>}
        </CheckQuestion>
      )}
      {progress?.completed && <p className="sprint-message" role="status">Loading your skill map…</p>}
      {error && <p className="sprint-message" role="alert">{error}</p>}
      {notice && <p className="sprint-message" role="status">{notice}</p>}
    </section>
  );
}
