"use client";

import { useEffect, useState } from "react";
import { postPilot, trackPilot } from "@/lib/pilot-client";

export function PilotMapControls({
  id, initialToken, initialRecognized, versus,
}: { id: string; initialToken: string | null; initialRecognized?: boolean; versus?: string }) {
  const [token, setToken] = useState(initialToken);
  const [recognized, setRecognized] = useState(initialRecognized);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const endpoint = `/api/sessions/${id}`;

  useEffect(() => { trackPilot(id, "map_view"); }, [id]);

  async function save(body: object) {
    setBusy(true);
    setStatus("");
    try {
      const response = await postPilot(endpoint, body);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Please try again.");
      return data;
    } catch (failure: unknown) {
      setStatus(failure instanceof Error ? failure.message : "Please try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function setSharing(enable: boolean) {
    const data = await save({ action: enable ? "share" : "revoke" });
    if (!data) return;
    setToken(data.token);
    setStatus(enable ? "Share link created." : "Share link turned off.");
  }

  const sharePath = token ? `/r/${token}` : null;
  async function copyLink() {
    if (!token) return;
    const url = new URL("/diagnostic?" + new URLSearchParams({ challenge: token }), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      trackPilot(id, "link_copy");
      setStatus("Challenge link copied.");
    } catch {
      setStatus("Open the preview and copy its address to share it.");
    }
  }

  return (
    <div className="mt-7 space-y-5 border-t border-slate-800 pt-5">
      <div>
        <p className="text-sm font-semibold text-white">Share or save your shape</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          A share link includes your anonymous radar and sample size. Your answers and lesson stay private.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {sharePath ? (
            <>
              <button type="button" className="btn-primary rounded-xl px-4 py-2 font-semibold" onClick={copyLink}>Copy challenge link</button>
              <a href={sharePath} target="_blank" rel="noreferrer" className="rounded-xl px-3 py-2 text-blue-300 hover:text-blue-200">Preview</a>
              <button type="button" disabled={busy} onClick={() => void setSharing(false)}
                className="rounded-xl px-3 py-2 text-slate-300 hover:text-white">Turn off link</button>
            </>
          ) : (
            <button type="button" disabled={busy} onClick={() => void setSharing(true)}
              className="btn-secondary rounded-xl px-4 py-2 font-semibold">Create share link</button>
          )}
          <a href={"/api/og?" + new URLSearchParams({ private: id, ...(versus && { vs: versus }) })}
            download="outclass-3-minute-check.png"
            onClick={() => trackPilot(id, "card_request")}
            className="rounded-xl px-3 py-2 text-blue-300 hover:text-blue-200">Save card image</a>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <p className="mr-1 text-slate-300">Does this map feel like you?</p>
        {[true, false].map((value) => (
          <button type="button" key={String(value)} aria-pressed={recognized === value} disabled={busy}
            onClick={async () => {
              if (await save({ action: "recognized", value })) {
                setRecognized(value);
                setStatus("Feedback recorded.");
              }
            }}
            className="rounded-lg border border-slate-700 px-3 py-1 text-slate-300 hover:border-blue-400 aria-pressed:border-blue-400 aria-pressed:text-blue-200">
            {value ? "Yes" : "Not yet"}
          </button>
        ))}
      </div>
      <p className="text-sm text-blue-200" role="status">{status}</p>
    </div>
  );
}
