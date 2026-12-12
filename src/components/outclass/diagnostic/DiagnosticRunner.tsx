"use client";

import { StudyFigure } from "../learn/StudyFigure";

import { useCallback, useEffect, useRef, useState } from "react";
import { DIAGNOSTIC_LEASE_MS } from "@/lib/outclass/adaptive";
import type { DiagnosticAction, DiagnosticView } from "@/lib/outclass/diagnostic-contract";
import { durationOptions } from "@/lib/outclass/onboarding";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { outclassSubjectTitle, starterSubjects, type SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassDiagnosticDuration, OutclassSubjectId } from "@/lib/outclass/types";
import { WorkpadDrawer } from "../tools/WorkpadDrawer";
import { FlagItemButton } from "../ui/FlagItemButton";
import { OutclassCard } from "../ui/OutclassCard";
import { TactileButton, TactileLink } from "../ui/TactileButton";
import { PlotChoices } from "../widgets/MatrixStudy";
import { SubjectPicker, assessmentLink } from "./SubjectPicker";
import { DiagnosticReveal } from "./DiagnosticReveal";

import { OttoMascot } from "../otto/OttoMascot";

type Intent = { action: "start" } | { action: "resume" } | { action: "pause" } | { action: "tick" } | { action: "back" }
  | { action: "answer"; itemId: string; choice: number | null };

interface Props {
  subject?: OutclassSubjectId;
  duration: OutclassDiagnosticDuration;
  initial: DiagnosticView | null;
  endpoint: string;
  diagnosticPath: string;
  brandedHost: boolean;
  dashboard: string;
  subjects: readonly SubjectOption<OutclassSubjectId>[];
}

function formatTimer(milliseconds: number) {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function DiagnosticRunner({ subject, duration, initial, endpoint, diagnosticPath, brandedHost, dashboard, subjects }: Props) {
  const [view, setView] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const latest = useRef(initial);
  const receivedAt = useRef(Date.now());
  const inFlight = useRef(false);
  const pendingPause = useRef(false);
  const pendingIntent = useRef<Intent | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const send = useCallback(async (intent: Intent): Promise<void> => {
    if (inFlight.current) {
      if (intent.action === "pause") pendingPause.current = true;
      else if (intent.action !== "tick") pendingIntent.current = intent;
      return;
    }
    const current = latest.current;
    if (intent.action !== "start" && !current) return;
    const request: DiagnosticAction = intent.action === "start"
      ? { action: "start", duration, ...(subject && { subject }) }
      : { ...intent, sessionId: current!.id, revision: current!.revision };

    inFlight.current = true;
    const showPending = intent.action !== "tick";
    if (showPending) {
      setBusy(true);
      setError("");
    }
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      const loginPath = outclassPath("/login", brandedHost);
      if (response.status === 401 || (response.redirected && new URL(response.url).pathname === loginPath)) {
        const params = new URLSearchParams({ duration: String(duration) });
        if (current) params.set("session", current.id);
        else if (subject) params.set("subject", subject);
        window.location.assign(outclassLoginPath(brandedHost, `/diagnostic?${params}`));
        return;
      }
      const result = await response.json() as { view?: DiagnosticView; error?: string };
      if (!response.ok || !result.view) throw new Error(result.error || "The diagnostic could not be saved. Try again.");
      latest.current = result.view;
      receivedAt.current = Date.now();
      setElapsed(0);
      setView(result.view);
      setError("");
      if (!current || result.view.completed !== current.completed) {
        const path = `${diagnosticPath}?duration=${duration}&session=${result.view.id}`;
        window.history.replaceState(null, "", path);
      }
    } catch (failure) {
      if (showPending) setError(failure instanceof Error ? failure.message : "The diagnostic could not be saved.");
    } finally {
      inFlight.current = false;
      if (showPending) setBusy(false);
      const queued = pendingIntent.current;
      pendingIntent.current = null;
      if (pendingPause.current) {
        pendingPause.current = false;
        if (latest.current?.running) void send({ action: "pause" });
      } else if (queued) {
        void send(queued);
      }
    }
  }, [brandedHost, diagnosticPath, duration, endpoint, subject]);

  useEffect(() => {
    if (!view || view.completed || (!view.running && view.breakRemainingMs === null)) return;
    const interval = window.setInterval(() => setElapsed(Math.max(0, Date.now() - receivedAt.current)), 250);
    return () => window.clearInterval(interval);
  }, [view]);

  useEffect(() => {
    if (!view?.running || view.completed) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void send({ action: "tick" });
    }, 9_000);
    return () => window.clearInterval(interval);
  }, [send, view?.completed, view?.running]);

  useEffect(() => {
    const pauseOnHide = () => {
      if (document.visibilityState === "hidden" && latest.current?.running) void send({ action: "pause" });
    };
    const saveOnExit = () => {
      const current = latest.current;
      if (!current?.running || current.completed) return;
      const json = JSON.stringify({ action: "pause", sessionId: current.id, revision: current.revision });
      void navigator.sendBeacon(endpoint, new Blob([json], { type: "application/json" }));
    };
    document.addEventListener("visibilitychange", pauseOnHide);
    window.addEventListener("pagehide", saveOnExit);
    return () => {
      document.removeEventListener("visibilitychange", pauseOnHide);
      window.removeEventListener("pagehide", saveOnExit);
    };
  }, [endpoint, send]);

  const item = view?.question;
  const running = view?.running && elapsed < DIAGNOSTIC_LEASE_MS;
  const breakRemaining = view?.breakRemainingMs === null || view?.breakRemainingMs === undefined
    ? null : Math.max(0, view.breakRemainingMs - elapsed);
  const remaining = view ? view.remainingMs - (view.running ? Math.min(elapsed, DIAGNOSTIC_LEASE_MS) : 0) : 0;
  const timeUp = remaining <= 0;
  const catalogIds = new Set(subjects.map(({ id }) => id));
  const active = view ? [...subjects, ...starterSubjects.filter(({ id }) => !catalogIds.has(id))]
    .filter(({ id }) => view.budget[id] > 0) : subjects;
  const answered = view ? active.reduce((sum, { id }) => sum + view.counts[id], 0) : 0;

  useEffect(() => {
    if (item?.id && running && breakRemaining === null && !document.activeElement?.closest("[data-outclass-item-flag]")) {
      heading.current?.focus({ preventScroll: true });
    }
  }, [item?.id, running, breakRemaining]);

  useEffect(() => {
    if (!view || view.completed || !view.running || !timeUp || document.visibilityState !== "visible") return;
    void send({ action: "tick" });
  }, [send, timeUp, view]);

  useEffect(() => {
    if (!item || !running || breakRemaining !== null || busy || remaining <= 0) return;
    const keyboard = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
        || (event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable],[data-outclass-workpad],[data-outclass-item-flag]"))) return;
      if (/^[1-4]$/.test(event.key)) {
        event.preventDefault();
        void send({ action: "answer", itemId: item.id, choice: Number(event.key) - 1 });
      } else if (event.key === "ArrowLeft" && answered > 0) {
        event.preventDefault();
        void send({ action: "back" });
      }
    };
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [answered, breakRemaining, busy, item, remaining, running, send]);

  if (view?.completed && view.result) return <DiagnosticReveal brandedHost={brandedHost} view={view} dashboard={dashboard} subjects={active} />;

  const profile = durationOptions.find(option => option.value === duration);
  if (!view) {
    return (
      <OutclassCard className="oc-account-card oc-diagnostic-start">
        <div className="oc-assessment-art" aria-hidden="true" />
        <h1>{subject ? outclassSubjectTitle(subjects, subject) : profile?.title} assessment</h1>
        <p>Plan for up to {duration} minutes. Skip a question if you’re unsure, or pause and finish later.{" "}
          <a className="oc-inline-link" href={assessmentLink(diagnosticPath, undefined, subject)}>Change time</a>
        </p>
        <SubjectPicker base={diagnosticPath} duration={duration} subjects={subjects} selected={subject} />
        <p>{subject ? "We’ll stay in " + outclassSubjectTitle(subjects, subject) + " and adapt the difficulty after each answer."
          : "We’ll move between subjects and adapt the difficulty as you go."}</p>
        {error && <p className="oc-auth-message" role="status">{error}</p>}
        <div className="oc-diagnostic-controls">
          <TactileButton disabled={busy} onClick={() => void send({ action: "start" })}>
            {busy ? "Starting…" : "Start assessment"}
          </TactileButton>
          <TactileLink variant="secondary" href={dashboard}>Dashboard</TactileLink>
        </div>
      </OutclassCard>
    );
  }

  const total = active.reduce((sum, { id }) => sum + view.budget[id], 0);
  const showQuestion = running && breakRemaining === null && !!item;

  return (
    <>
      <div className="oc-diagnostic-hud">
        <div className="oc-diagnostic-hud-top">
          <strong>{showQuestion ? `Question ${Math.min(answered + 1, total)} of ${total}` : `${answered} of ${total} questions completed`}</strong>
          <div className="oc-workpad-hud">
            <span className="oc-diagnostic-timer" aria-label="Active time remaining">{formatTimer(remaining)} left</span>
            {item && <WorkpadDrawer questionKey={item.id} mentalMathOnly={item.mentalMathOnly} available={showQuestion && !timeUp} />}
          </div>
        </div>
        <div className="oc-diagnostic-segments" aria-label="Subject progress">
          {active.map(({ id: subject, title }) => (
            <div key={subject} className={subject === item?.subject ? "oc-diagnostic-active" : undefined}>
              <span>{title}</span>
              <progress max={view.budget[subject]} value={view.counts[subject]} aria-label={`${title} progress`} />
            </div>
          ))}
        </div>
      </div>
      <OutclassCard className="oc-account-card oc-diagnostic-card">
        {error && <p className="oc-auth-message" role="status">{error}</p>}
        {showQuestion ? (
          <>
            <section key={item.id} className="oc-assessment-question">
              <div className="oc-diagnostic-topic">
                <span>{outclassSubjectTitle(active, item.subject)}</span>
                {item.mentalMathOnly && <span className="oc-mental-tag">Mental math only</span>}
                {item.rising && <span className="oc-diagnostic-rising">
                  Getting harder ↑
                </span>}
              </div>
              <h1 ref={heading} tabIndex={-1}>{item.prompt}</h1>
              {item.exhibit && <StudyFigure key={item.id} exhibit={item.exhibit} />}
              <PlotChoices key={item.id} question={item} disabled={busy || remaining <= 0}>
              <div className="oc-diagnostic-answers">
                {item.options.map((option, index) => (
                  <TactileButton key={`${item.id}:${index}`} variant="secondary" disabled={busy || remaining <= 0}
                    onClick={() => void send({ action: "answer", itemId: item.id, choice: index })}>
                    <kbd>{index + 1}</kbd><span>{option}</span>
                  </TactileButton>
                ))}
              </div>
              </PlotChoices>
              <button type="button" className="oc-diagnostic-text-button" disabled={busy || remaining <= 0}
                onClick={() => void send({ action: "answer", itemId: item.id, choice: null })}>Skip this question</button>
            </section>
            <div className="oc-diagnostic-controls oc-diagnostic-footer">
              <div className="oc-diagnostic-controls">
                <TactileButton variant="secondary" disabled={busy || answered === 0} onClick={() => void send({ action: "back" })}>
                  ← Back
                </TactileButton>
                <TactileButton variant="secondary" disabled={busy} onClick={() => void send({ action: "pause" })}>
                  Pause
                </TactileButton>
              </div>
              <FlagItemButton key={item.id} target={{ context: "diagnostic", itemId: item.id, activityId: view.id }}
                endpoint={brandedHost ? "/api/outclass/flag-item" : "/outclass/api/flag-item"} />
            </div>
          </>
        ) : (
          <>
            <OttoMascot mood="encouraging" size={76} />
            <h1>{breakRemaining === null ? "Assessment paused" : "Take a breather"}</h1>
            <p>{breakRemaining === null ? "Your answers and active time are saved."
              : `Your active timer is paused. Continue when the ${formatTimer(breakRemaining)} break is over.`}</p>
            <div className="oc-diagnostic-controls">
              <TactileButton disabled={busy || (breakRemaining !== null && breakRemaining > 0)}
                onClick={() => void send({ action: "resume" })}>
                {breakRemaining === null ? "Resume assessment" : "Continue assessment"}
              </TactileButton>
              <TactileLink variant="secondary" href={dashboard}>Dashboard</TactileLink>
              {breakRemaining === null && <a className="oc-inline-link" href={diagnosticPath}>Choose a different assessment</a>}
            </div>
          </>
        )}
      </OutclassCard>
    </>
  );
}
