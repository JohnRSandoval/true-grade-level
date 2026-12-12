"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DOMAIN_META, type DiagnosticMode } from "@/lib/domains";
import { CheckQuestion } from "./CheckQuestion";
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

  const applyProgress = useCallback((data: ProgressReply) => {
    if (data.completed) {
      clockStart.current = null;
      rememberAttempt(key, null);
      setProgress(data);
      router.replace(data.resultPath || `/r/${data.id}`);
      return;
    }
    // Keep fractional seconds when an answer arrives between two clock ticks.
    const start = Date.now() - data.elapsedSeconds * 1000;
    clockStart.current = Math.min(clockStart.current ?? start, start);
    setElapsed((previous) => Math.max(previous, data.elapsedSeconds));
    setProgress(data);
  }, [key, router]);

  useEffect(() => {
    let active = true;
    async function start() {
      const saved = attemptId ? null : savedAttempt(key);
      const id = attemptId || saved || crypto.randomUUID();
      rememberAttempt(key, id);
      let response = await postPilot("/api/sessions", { id, mode, resume, challenge });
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
    const tick = () => {
      if (clockStart.current === null) return;
      const seconds = Math.floor((Date.now() - clockStart.current) / 1000);
      setElapsed((previous) => Math.max(previous, seconds));
    };
    const interval = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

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

  if (!progress?.question) {
    return (
      <div className="oc-card mx-auto max-w-2xl rounded-3xl p-8">
        <h1 className="text-3xl" role="status">
          {error ? "The check couldn’t start" : progress?.completed ? "Opening your skill map…" : "Preparing the first question…"}
        </h1>
        {error && <p className="mt-3 text-sm text-rose-800" role="alert">{error}</p>}
        {error && <button className="oc-button oc-button--primary mt-5"
          onClick={() => { setError(""); setRetry(retry + 1); }}>Try again</button>}
      </div>
    );
  }

  const { question, sampled, carried, total } = progress;
  return (
    <>
      <CheckQuestion id={question.id} subject={DOMAIN_META[question.domain].label}
        skill={question.skill} prompt={question.prompt} options={question.options}
        sampled={sampled - carried} total={total - carried} fixedLength seconds={elapsed} busy={busy}
        onAnswer={choice => void update({ action: "answer", choice })}
        onBack={() => void update({ action: "back" })}>
        {carried > 0 && <p className="sprint-message">We’ve kept your first {carried} answers. This longer check adds {total - carried} questions.</p>}
        {challenge && <p className="sprint-message">You’ll see both maps when you finish.</p>}
      </CheckQuestion>
      {error && <p className="sprint-message" role="alert">{error}</p>}
    </>
  );
}
