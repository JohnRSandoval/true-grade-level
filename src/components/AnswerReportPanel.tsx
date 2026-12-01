"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { postPilot } from "@/lib/pilot-client";
import type { AnswerReview as Review } from "@/lib/pilot-report";
import { AnswerReview } from "./AnswerReview";

export function AnswerReportPanel({ id, review, missedCount }: {
  id: string;
  review: Review | null;
  missedCount: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const headline = missedCount > 0
    ? `See the ${missedCount} ${missedCount === 1 ? "question" : "questions"} you missed + explanations`
    : "See your answers + explanations";

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const email = new FormData(event.currentTarget).get("reportEmail");
    setBusy(true);
    setError("");
    try {
      const response = await postPilot(`/api/sessions/${id}`, { action: "answer_report", email });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "We couldn’t unlock your report. Try again.");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "We couldn’t unlock your report. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="answer-report" aria-label="Answer breakdown and fix plan"
      className="mt-5 scroll-mt-20 rounded-2xl border border-slate-700 bg-[#101929] p-5 sm:p-7">
      {review ? <AnswerReview review={review} /> : (
        <>
          <h2 className="font-serif-display text-3xl text-white">{headline}</h2>
          <form onSubmit={unlock} className="mt-4 max-w-xl">
            <label htmlFor="answer-report-email" className="block text-sm font-medium text-slate-200">Email address</label>
            <div className="mt-2 flex flex-wrap gap-2 sm:flex-nowrap">
              <input type="email" id="answer-report-email" name="reportEmail" autoComplete="email" maxLength={254} required
                className="min-h-11 min-w-0 w-full rounded-lg border border-slate-600 bg-[#0a1423] px-3 text-base text-white focus:border-sky-300 focus:outline-none" />
              <button type="submit" disabled={busy} className="min-h-11 shrink-0 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:opacity-65">
                {busy ? "Unlocking…" : "Unlock my breakdown"}
              </button>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
              Your email is saved with this report, which opens here as soon as you submit.
            </p>
          </form>
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
    </section>
  );
}
