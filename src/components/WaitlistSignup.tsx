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
          <label htmlFor={emailId} className="block text-sm text-slate-600">Email address</label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input id={emailId} type="email" autoComplete="email" required maxLength={254}
              value={email} onChange={(event) => setEmail(event.target.value)}
              className="min-w-0 rounded-lg border border-[#dce4f3] bg-white px-3 py-2 text-sm text-[#0e1c43] focus:border-blue-400 focus-visible:outline-blue-600" />
            <button type="submit" disabled={busy} className="oc-button oc-button--secondary">
              {busy ? "Saving…" : demo ? "Join the waitlist" : "Get beta updates"}
            </button>
          </div>
        </form>
      )}
      <p className="mt-2 text-blue-700" role="status">{status}</p>
    </>
  );

  return demo ? (
    <section aria-labelledby={titleId} className="mt-5 rounded-2xl border border-[#dce4f3] bg-white p-5 text-sm text-slate-600 sm:p-6">
      <h2 id={titleId} className="text-2xl text-[#0e1c43]">Early access waitlist</h2>
      <p className="mt-1">Get updates when new subjects and lessons are available.</p>
      {signup}
    </section>
  ) : (
    <details className="mt-8 border-t border-[#dce4f3] pt-4 text-sm text-slate-600">
      <summary className="cursor-pointer font-medium text-slate-600">Get occasional beta updates</summary>
      {signup}
    </details>
  );
}
