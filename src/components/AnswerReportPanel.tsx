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
    ? `Review the ${missedCount} ${missedCount === 1 ? "question" : "questions"} you missed`
    : "See your practice plan";

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const email = new FormData(event.currentTarget).get("reportEmail");
    setBusy(true);
    setError("");
    try {
      const response = await postPilot(`/api/sessions/${id}`, { action: "answer_report", email });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "We couldn’t open your report. Try again.");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "We couldn’t open your report. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="answer-report" aria-label="Answer review and practice plan"
      className="mt-5 scroll-mt-20 rounded-2xl border border-[#dce4f3] bg-white p-5 sm:p-7">
      {review ? <AnswerReview review={review} /> : (
        <>
          <h2 className="text-3xl text-[#0e1c43]">{headline}</h2>
          <form onSubmit={unlock} className="mt-4 max-w-xl">
            <label htmlFor="answer-report-email" className="block text-sm font-medium text-[#0e1c43]">Email address</label>
            <div className="mt-2 flex flex-wrap gap-2 sm:flex-nowrap">
              <input type="email" id="answer-report-email" name="reportEmail" autoComplete="email" maxLength={254} required
                className="min-h-11 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 text-base focus:border-blue-600 focus-visible:outline-blue-600" />
              <button type="submit" disabled={busy} className="oc-button oc-button--primary shrink-0">
                {busy ? "Opening…" : "Show my review"}
              </button>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
              We’ll save your email with this report. Your review opens on this page.
            </p>
          </form>
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-rose-800">{error}</p>}
    </section>
  );
}
