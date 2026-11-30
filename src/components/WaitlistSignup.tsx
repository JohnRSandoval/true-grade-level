"use client";

import { useId, useState, type FormEvent } from "react";
import { postPilot } from "@/lib/pilot-client";

type Props = { id: string; demo?: never } | { demo: string; id?: never };

export function WaitlistSignup({ id, demo }: Props) {
  const emailId = useId();
  const titleId = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      const result = await postPilot("/api/waitlist", demo ? { demo, email } : { id, email });
      const data = await result.json();
      if (!result.ok) throw new Error(data.error || "Please try again.");
      setSaved(true);
      setEmail("");
      setStatus("You’re on the beta list.");
    } catch (error: unknown) {
      setStatus(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const signup = (
    <>
      {!saved && (
        <form onSubmit={join} className="mt-3">
          <label htmlFor={emailId} className="block text-sm text-slate-400">Email for optional pilot updates</label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input id={emailId} type="email" autoComplete="email" required maxLength={254}
              value={email} onChange={(event) => setEmail(event.target.value)}
              className="min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-400 focus:outline-none" />
            <button type="submit" disabled={busy} className="btn-secondary rounded-lg px-3 py-2 font-semibold">
              {busy ? "Saving…" : demo ? "Join the waitlist" : "Join the beta list"}
            </button>
          </div>
        </form>
      )}
      <p className="mt-2 text-blue-200" role="status">{status}</p>
    </>
  );

  return demo ? (
    <section aria-labelledby={titleId} className="mt-5 rounded-2xl border border-slate-800 bg-[#101929] p-5 text-sm text-slate-300 sm:p-6">
      <h2 id={titleId} className="font-serif-display text-2xl text-white">Early access waitlist</h2>
      <p className="mt-1">Get updates about a pathway to mastering every subject.</p>
      {signup}
    </section>
  ) : (
    <details className="mt-8 border-t border-slate-800 pt-4 text-sm text-slate-300">
      <summary className="cursor-pointer font-medium text-slate-300">Get occasional beta updates</summary>
      {signup}
    </details>
  );
}
