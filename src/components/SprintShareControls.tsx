"use client";

import { Download, Users } from "lucide-react";
import { useState } from "react";

export function SprintShareControls({ attemptId, token: initialToken, versus }: {
  attemptId?: string; token: string | null; versus?: string;
}) {
  const [token, setToken] = useState(initialToken);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState("");
  const imageQuery = new URLSearchParams({ download: "1" });
  imageQuery.set(attemptId ? "private" : "slug", attemptId ?? initialToken ?? "");
  if (versus) imageQuery.set("vs", versus);
  const image = "/api/og?" + imageQuery;

  async function challenge() {
    setBusy(true);
    setStatus("");
    setManual("");
    try {
      let ownToken = token;
      if (!ownToken && attemptId) {
        const response = await fetch("/api/sprint", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "share", attemptId }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || typeof result?.token !== "string") throw new Error(result?.error ?? "Couldn’t create your challenge link.");
        ownToken = result.token;
        setToken(ownToken);
      }
      if (!ownToken) return;
      const url = new URL("/diagnostic?" + new URLSearchParams({ challenge: ownToken }), window.location.origin);
      try {
        await navigator.clipboard.writeText(url.href);
        setStatus("Challenge link copied.");
      } catch {
        setManual(url.href);
        setStatus("Copy this link to send the challenge.");
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Couldn’t create your challenge link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sprint-share-controls">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="sprint-result-button sprint-result-button-secondary" onClick={() => void challenge()} disabled={busy}>
          <Users size={17} aria-hidden="true" /> {busy ? "Creating link…" : "Challenge a friend"}
        </button>
        <a className="sprint-result-button sprint-result-button-secondary" href={image} download="outclass-3-minute-check.png">
          <Download size={17} aria-hidden="true" /> Save card image
        </a>
      </div>
      {attemptId && <p className="text-sm text-slate-400">Challenge links share your anonymous map and question count.</p>}
      <p className={status ? "text-sm text-blue-200" : "sr-only"} role="status">{status}</p>
      {manual && <input type="url" readOnly value={manual} aria-label="Challenge link" onFocus={event => event.currentTarget.select()} />}
      {attemptId && token && <a className="text-sm font-semibold text-blue-300" href={"/r/" + encodeURIComponent(token)}>
        Open shared map
      </a>}
    </div>
  );
}
