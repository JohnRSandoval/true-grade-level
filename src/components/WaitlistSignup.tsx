"use client";

import { useState, type FormEvent } from "react";
import { postPilot } from "@/lib/pilot-client";

export function WaitlistSignup({ id }: { id: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      const result = await postPilot("/api/waitlist", { id, email });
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

  return (
    <details className="mt-8 border-t border-slate-800 pt-4 text-sm text-slate-300">
      <summary className="cursor-pointer font-medium text-slate-300">Get occasional beta updates</summary>
      {!saved && (
        <form onSubmit={join} className="mt-3">
          <label htmlFor="pilot-email" className="block text-sm text-slate-400">Email for optional pilot updates</label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input id="pilot-email" type="email" autoComplete="email" required maxLength={254}
              value={email} onChange={(event) => setEmail(event.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-400 focus:outline-none" />
            <button type="submit" disabled={busy} className="btn-secondary rounded-lg px-3 py-2 font-semibold">
              {busy ? "Saving…" : "Join the beta list"}
            </button>
          </div>
        </form>
      )}
      <p className="mt-2 text-blue-200" role="status">{status}</p>
    </details>
  );
}
