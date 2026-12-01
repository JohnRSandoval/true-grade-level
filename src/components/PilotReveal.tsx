"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { postPilot } from "@/lib/pilot-client";

type RevealAction = "subscribe" | "skip" | "back";

export function PilotReveal({ id, revision }: { id: string; revision: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState<RevealAction | null>(null);
  const [error, setError] = useState("");
  const [reportEmail, setReportEmail] = useState("");

  async function reveal(choice: RevealAction, form?: FormData, includeReport = true) {
    if (busy) return;
    setBusy(choice);
    setError("");
    try {
      const response = await postPilot(`/api/sessions/${id}`, choice === "back" ? { action: "back", revision } : {
        action: "reveal",
        choice,
        reportEmail: includeReport ? reportEmail.trim() : undefined,
        ...(form ? {
          name: form.get("name"),
          email: form.get("email"),
          consent: form.get("consent") === "on",
          earlyAccessInterest: form.get("earlyAccessInterest") === "on",
        } : {}),
      });
      const data = await response.json() as { resultPath?: string; completed?: boolean; error?: string };
      if (choice === "back") {
        if ((response.ok || response.status === 409) && data.completed === false) {
          router.replace(`/diagnostic?attempt=${encodeURIComponent(id)}`);
          return;
        }
        if (response.status === 409 && data.resultPath && !data.resultPath.endsWith("/reveal")) {
          router.replace(data.resultPath);
          return;
        }
        throw new Error(data.error || "Couldn’t reopen the last question. Reload and try again.");
      }
      if (!response.ok || !data.resultPath) {
        throw new Error(data.error || "We couldn’t open your map. Try again.");
      }
      router.replace(data.resultPath);
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "We couldn’t open your map. Try again.");
      setBusy(null);
    }
  }

  function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void reveal("subscribe", new FormData(event.currentTarget));
  }

  return (
    <section className="grid items-start gap-7 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
      <div>
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Check complete
        </p>
        <h1 className="mt-3 max-w-md font-serif-display text-5xl leading-none tracking-tight text-white sm:text-6xl">
          Your skill map is ready.
        </h1>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300 sm:text-base">
          Your estimated grade levels are ready to view. You can also unlock a review of your missed questions.
        </p>
        <button type="button" disabled={Boolean(busy)} onClick={() => void reveal("back")}
          className="mt-3 inline-flex min-h-11 items-center rounded text-sm font-semibold text-blue-300 hover:text-blue-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300 disabled:opacity-65">
          {busy === "back" ? "Reopening the question…" : "← Back to last question"}
        </button>
      </div>

      <div className="rounded-2xl border border-slate-700 bg-[#111c2e] p-5 sm:p-7">
        <form onSubmit={(event) => {
          event.preventDefault();
          void reveal("skip");
        }} aria-busy={busy === "skip"}>
          <h2 className="font-display text-xl font-semibold text-white">View your skill map</h2>
          <label htmlFor="reveal-report-email" className="mt-4 block text-sm font-medium text-slate-200">
            Email for your answer breakdown (optional)
          </label>
          <input id="reveal-report-email" name="reportEmail" type="email" autoComplete="email" maxLength={254}
            value={reportEmail} onChange={(event) => setReportEmail(event.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-600 bg-[#0a1423] px-3 text-base text-white focus:border-sky-300 focus:outline-none" />
          <p className="mt-2 text-xs leading-relaxed text-slate-400">Enter your email to see your missed answers and fix plan on the next page.</p>
          <button type="submit" disabled={Boolean(busy)}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300 disabled:opacity-65">
            {busy === "skip" ? "Opening your map…" : "View my map"}
            {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </form>
        {reportEmail && (
          <button type="button" disabled={Boolean(busy)} onClick={() => void reveal("skip", undefined, false)}
            className="mt-2 inline-flex min-h-10 w-full items-center justify-center rounded text-sm font-semibold text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
            View my map without email
          </button>
        )}
        <details className="mt-5 border-t border-slate-700 pt-4">
          <summary className="cursor-pointer rounded text-sm font-semibold text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
            Get product updates (optional)
          </summary>
          <form onSubmit={subscribe} aria-busy={busy === "subscribe"}>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-200">
                Name
                <input name="name" autoComplete="name" required maxLength={80}
                  className="min-h-11 min-w-0 rounded-lg border border-slate-600 bg-[#0a1423] px-3 text-base text-white focus:border-sky-300 focus:outline-none" />
              </label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-200">
                Email
                <input name="email" type="email" autoComplete="email" required maxLength={254}
                  className="min-h-11 min-w-0 rounded-lg border border-slate-600 bg-[#0a1423] px-3 text-base text-white focus:border-sky-300 focus:outline-none" />
              </label>
            </div>
            <div className="mt-5 space-y-3 text-sm leading-relaxed text-slate-300">
              <label className="flex items-start gap-2.5">
                <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0 accent-blue-400" />
                <span>I agree to receive marketing emails from True Grade Level, including product updates and offers.</span>
              </label>
              <label className="flex items-start gap-2.5">
                <input type="checkbox" name="earlyAccessInterest" className="mt-1 h-4 w-4 shrink-0 accent-blue-400" />
                <span>I’m interested in early access to a pathway to mastering every subject.</span>
              </label>
            </div>
            <button type="submit" disabled={Boolean(busy)}
              className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-600 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-blue-400 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300 disabled:opacity-65">
              {busy === "subscribe" ? "Saving…" : "Sign up and view my map"}
            </button>
          </form>
        </details>
        {error && <p className="mt-3 text-sm text-rose-300" role="alert">{error}</p>}
      </div>
    </section>
  );
}
