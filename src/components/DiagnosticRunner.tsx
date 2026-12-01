"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DOMAIN_META, type DiagnosticMode } from "@/lib/domains";
import { postPilot } from "@/lib/pilot-client";
import type { DiagnosticProgress } from "@/lib/pilot-types";

type ProgressReply = DiagnosticProgress & { resultPath?: string | null; error?: string };

function savedAttempt(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function rememberAttempt(key: string, id: string | null) {
  try {
    if (id) sessionStorage.setItem(key, id);
    else sessionStorage.removeItem(key);
  } catch {
    // The current attempt still works when browser storage is unavailable.
  }
}

function formatTime(seconds: number) {
  const whole = Math.max(0, seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function DiagnosticRunner({
  mode, resume, challenge, attemptId,
}: { mode: DiagnosticMode; resume: string | null; challenge: string | null; attemptId?: string }) {
  const router = useRouter();
  const key = `tgl:attempt:${mode}:${resume || ""}:${challenge || ""}`;
  const [progress, setProgress] = useState<DiagnosticProgress>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [retry, setRetry] = useState(0);
  const startRequest = useRef<Promise<ProgressReply> | null>(null);
  const submitting = useRef(false);
  const clockStart = useRef<number | null>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);

  const applyProgress = useCallback((data: ProgressReply) => {
    if (data.completed) {
      rememberAttempt(key, null);
      setProgress(data);
      router.replace(data.resultPath || `/r/${data.id}`);
      return;
    }
    clockStart.current = Date.now() - data.elapsedSeconds * 1000;
    setElapsed(data.elapsedSeconds);
    setProgress(data);
  }, [key, router]);

  useEffect(() => {
    let active = true;
    async function start() {
      const saved = attemptId ? null : savedAttempt(key);
      const id = attemptId || saved || crypto.randomUUID();
      rememberAttempt(key, id);
      let response = await postPilot("/api/sessions", { id, mode, resume, challenge, resumeSaved: Boolean(saved) });
      if (response.status === 409 && !attemptId) {
        const fresh = crypto.randomUUID();
        rememberAttempt(key, fresh);
        response = await postPilot("/api/sessions", { id: fresh, mode, resume, challenge });
      }
      const data = await response.json() as ProgressReply;
      if (!response.ok) throw new Error(data.error || "The check could not start.");
      return data;
    }
    startRequest.current ||= start();
    startRequest.current.then((data) => {
      if (active) applyProgress(data);
    }).catch((failure: unknown) => {
      if (!active) return;
      startRequest.current = null;
      setError(failure instanceof Error ? failure.message : "The check could not start.");
    });
    return () => { active = false; };
  }, [applyProgress, attemptId, challenge, key, mode, resume, retry]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (clockStart.current !== null) setElapsed(Math.floor((Date.now() - clockStart.current) / 1000));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const questionId = progress?.question?.id;
  useEffect(() => {
    if (questionId) questionHeading.current?.focus({ preventScroll: true });
  }, [questionId]);

  const update = useCallback(async (action: { action: "answer"; choice: number } | { action: "back" }) => {
    if (!progress?.question || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    const failureMessage = action.action === "back"
      ? "Couldn’t go back a question. Try again."
      : "Your answer could not be saved. Try again.";
    try {
      const response = await postPilot(`/api/sessions/${progress.id}`, {
        ...action, questionId: progress.question.id, sampled: progress.sampled, revision: progress.revision,
      });
      const data = await response.json() as ProgressReply;
      if ((!response.ok && response.status !== 409) || !data.id) {
        throw new Error(data.error || failureMessage);
      }
      applyProgress(data);
      if (response.status === 409 && !data.completed) {
        setError("Your progress changed in another tab. Try again here.");
      }
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : failureMessage);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }, [applyProgress, progress]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || !/^[1-4]$/.test(event.key)) return;
      void update({ action: "answer", choice: Number(event.key) - 1 });
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [update]);

  if (!progress?.question) {
    return (
      <div className="glass-panel mx-auto max-w-2xl rounded-3xl p-8">
        <h1 className="font-serif-display text-3xl text-white" role="status">
          {error ? "The check couldn’t start" : progress?.completed ? "Opening your skill map…" : "Preparing the first question…"}
        </h1>
        {error && <p className="mt-3 text-sm text-rose-300" role="alert">{error}</p>}
        {error && <button className="btn-primary mt-5 rounded-xl px-4 py-2 text-sm font-bold"
          onClick={() => { setError(""); setRetry(retry + 1); }}>Try again</button>}
      </div>
    );
  }

  const { question, sampled, carried, total } = progress;
  const remaining = 180 - elapsed;
  return (
    <div className="mx-auto max-w-2xl">
      {carried > 0 && (
        <p className="mb-5 rounded-xl border border-blue-500/25 bg-blue-500/10 px-4 py-3 text-sm text-blue-200">
          {carried} sprint answers carried over. {total - carried} new questions in this deep dive.
        </p>
      )}
      {challenge && (
        <p className="mb-4 text-sm text-emerald-300">Friend challenge. You can compare maps when you finish.</p>
      )}
      <div className="mb-4 flex justify-between text-sm text-slate-300">
        <span>Question {sampled - carried + 1} of {total - carried}</span>
        <span className="tabular-nums" aria-label={mode === "sprint_12" ? "Three-minute pace" : "Elapsed time"}>
          {mode === "sprint_12"
            ? remaining >= 0 ? formatTime(remaining) : `+${formatTime(-remaining)}`
            : formatTime(elapsed)}
        </span>
      </div>
      <progress className="mb-5 h-2 w-full accent-blue-400" value={sampled - carried}
        max={total - carried} aria-label="Check progress" />
      <article className="glass-panel rounded-3xl p-5 sm:p-8" aria-busy={busy}>
        <p className="text-sm font-medium text-blue-300">{DOMAIN_META[question.domain].label} · {question.skill}</p>
        <h1 ref={questionHeading} tabIndex={-1} className="mt-3 font-serif-display text-2xl leading-snug text-white outline-none sm:text-3xl">
          {question.prompt}
        </h1>
        <div className="mt-6 space-y-3">
          {question.options.map((option, index) => (
            <button key={`${question.id}-${index}`} type="button" disabled={busy}
              onClick={(event) => {
                event.currentTarget.blur();
                void update({ action: "answer", choice: index });
              }}
              className="flex w-full items-start gap-3 rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-3 text-left text-sm leading-relaxed text-slate-100 transition-colors hover:bg-slate-800/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:opacity-70">
              <span className="font-mono text-blue-300">{index + 1}</span>
              <span>{option}</span>
            </button>
          ))}
        </div>
        <p className="mt-5 text-xs text-slate-400">Select an answer or press 1–4.</p>
        {error && <p className="mt-3 text-sm text-rose-300" role="alert">{error}</p>}
      </article>
      {sampled > carried && (
        <button type="button" disabled={busy} onClick={() => void update({ action: "back" })}
          className="mt-3 inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-semibold text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:opacity-50">
          ← Back
        </button>
      )}
    </div>
  );
}
