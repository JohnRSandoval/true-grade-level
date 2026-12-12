"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { postPilot, trackPilot } from "@/lib/pilot-client";
import { WaitlistSignup } from "./WaitlistSignup";
import type { lessonView } from "@/lib/pilot-lesson";

type LessonView = ReturnType<typeof lessonView>;

function WorkedExample() {
  return (
    <div className="mt-5 space-y-3 text-base leading-relaxed text-slate-600">
      <p>Imagine a list of records in memory. The first record starts at byte <strong className="text-[#0e1c43]">100</strong>. Each record takes <strong className="text-[#0e1c43]">8</strong> bytes. The first record has index 0, so the record at index 3 starts 24 bytes later.</p>
      <pre className="overflow-x-auto rounded-xl border border-[#dce4f3] bg-blue-50 p-4 text-blue-700"><code>{"offset(i) = 100 + 8 × i\noffset(3) = 100 + 8 × 3 = 124"}</code></pre>
      <p>In a linear equation, the <strong className="text-[#0e1c43]">base address</strong> is the starting value and the <strong className="text-[#0e1c43]">stride</strong> is the slope. If you know two offsets, divide their difference by the number of steps. Then walk back to index 0.</p>
    </div>
  );
}

export function PilotLesson({ id, initial }: { id: string; initial: LessonView }) {
  const router = useRouter();
  const [view, setView] = useState(initial);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dueLabel, setDueLabel] = useState("");
  const { starting, practice, followUp, step, prompt, dueAt } = view;
  const waiting = !step && Boolean(dueAt) && !followUp;

  useEffect(() => { trackPilot(id, "lesson_open"); }, [id]);
  useEffect(() => { setView(initial); }, [initial]);
  useEffect(() => {
    if (!dueAt) return;
    setDueLabel(new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeStyle: "short" }).format(new Date(dueAt)));
    if (!waiting) return;
    const wait = Date.parse(dueAt) - Date.now();
    if (wait <= 0) return;
    const timer = window.setTimeout(() => router.refresh(), wait + 700);
    return () => window.clearTimeout(timer);
  }, [dueAt, router, waiting]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !step) return;
    const value = Number(input);
    if (!/^-?\d+$/.test(input.trim()) || !Number.isSafeInteger(value)) {
      setError("Enter a whole number.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await postPilot(`/api/sessions/${id}`, { action: "lesson_answer", step, value });
      const data = await response.json() as { lesson?: LessonView; error?: string };
      if ((!response.ok && response.status !== 409) || !data.lesson) {
        throw new Error(data.error || "Your answer could not be saved.");
      }
      setView(data.lesson);
      setInput("");
      if (response.status === 409) setError("The lesson has moved to the next step in this browser.");
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "Your answer could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="mt-5">
      <p className="text-sm font-medium text-emerald-800">Systems → Math</p>
      <h1 className="mt-2 text-4xl leading-tight text-[#0e1c43] sm:text-5xl">From array offsets to linear equations</h1>
      <p className="mt-3 text-base leading-relaxed text-slate-600">Find the starting value when a number changes by the same amount each step.</p>

      {step === "practice" && (
        <section className="oc-card mt-6 rounded-2xl p-5 sm:p-6">
          <h2 className="text-2xl text-[#0e1c43]">How to find the starting value</h2>
          <WorkedExample />
        </section>
      )}

      {prompt && (
        <form onSubmit={submit} className="mt-6 rounded-2xl border border-[#dce4f3] bg-white p-5 sm:p-6">
          <h2 className="text-2xl text-[#0e1c43]">
            {step === "starting" ? "Try a question" : step === "practice" ? "Try it yourself" : "Next-day check"}
          </h2>
          <label htmlFor="lesson-answer" className="mt-3 block text-base leading-relaxed text-[#0e1c43]">{prompt}</label>
          <div className="mt-4 flex flex-wrap gap-3">
            <input id="lesson-answer" inputMode="numeric" type="text" autoComplete="off" required
              value={input} onChange={(event) => setInput(event.target.value)}
              className="w-32 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-[#0e1c43] focus:border-blue-400 focus-visible:outline-blue-600"
              aria-describedby={error ? "lesson-error" : undefined} />
            <button type="submit" disabled={busy}
              className="oc-button oc-button--primary disabled:opacity-60">
              {busy ? "Saving…" : "Submit answer"}
            </button>
          </div>
        </form>
      )}

      {waiting && dueAt && practice && (
        <section className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-50 p-5 sm:p-6">
          <h2 className="text-2xl text-[#0e1c43]">Your next check is scheduled</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#0e1c43]">
            <strong>{practice.correct ? "You got it." : "Here’s how to work out the practice answer."}</strong>{" "}
            {practice.explanation}
          </p>
          <p className="mt-2 text-sm text-slate-600">
            Your next question opens <time dateTime={dueAt} className="font-semibold text-emerald-800">{dueLabel || "24 hours after practice"}</time>.
            Open your map or bookmark this page and return in the same browser.
          </p>
          <button type="button" onClick={() => router.refresh()} className="mt-4 text-sm font-semibold text-emerald-800 hover:text-emerald-800">
            Refresh check status
          </button>
        </section>
      )}

      {followUp && (
        <section className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-50 p-5 sm:p-6">
          <h2 className="text-2xl text-[#0e1c43]">{followUp.correct ? "You applied the idea in a new context" : "Next-day check complete"}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{followUp.explanation}</p>
          <p className="mt-2 text-sm text-emerald-800">Your skill map includes this check.</p>
        </section>
      )}

      {starting && step !== "followUp" && !followUp && (
        <details className="mt-5 border-y border-[#dce4f3] py-3 text-sm text-slate-600">
          <summary className="cursor-pointer font-medium text-[#0e1c43]">Review your starting check</summary>
          <p className="mt-2">You answered {starting.value}. {starting.explanation}</p>
        </details>
      )}
      {practice && followUp && (
        <details className="border-b border-[#dce4f3] py-3 text-sm text-slate-600">
          <summary className="cursor-pointer font-medium text-[#0e1c43]">Review your practice answer</summary>
          <p className="mt-2">You answered {practice.value}. {practice.explanation}</p>
        </details>
      )}
      {practice && !step && <WaitlistSignup id={id} />}
      {error && <p id="lesson-error" className="mt-4 text-sm text-rose-800" role="alert">{error}</p>}
    </article>
  );
}
