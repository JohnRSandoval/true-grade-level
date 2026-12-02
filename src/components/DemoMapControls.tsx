"use client";

import { useState } from "react";
import { Link2, Users } from "lucide-react";

export function DemoMapControls({ token, versus }: { token: string; versus?: string }) {
  const [status, setStatus] = useState("");
  const [manualLink, setManualLink] = useState("");

  async function copy(kind: "share" | "challenge") {
    const pathname = kind === "share" ? `/r/${encodeURIComponent(token)}` : "/diagnostic";
    const url = new URL(pathname, window.location.origin);
    if (kind === "challenge") url.searchParams.set("challenge", token);
    else if (versus) url.searchParams.set("vs", versus);
    setManualLink("");
    try {
      await navigator.clipboard.writeText(url.href);
      setStatus(kind === "challenge" ? "Challenge link copied." : "Demo link copied.");
    } catch {
      setStatus("Copy this link to share it.");
      setManualLink(url.href);
    }
  }

  const buttonClass = "inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-blue-200 hover:border-blue-400/50 hover:bg-blue-400/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:text-sm";

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void copy("share")} className={buttonClass}>
          <Link2 className="h-4 w-4" aria-hidden="true" /> Share demo
        </button>
        <button type="button" onClick={() => void copy("challenge")} className={buttonClass}>
          <Users className="h-4 w-4" aria-hidden="true" /> Challenge a friend
        </button>
        <a href={"/api/og?" + new URLSearchParams({ slug: token, download: "1", ...(versus && { vs: versus }) })}
          className={buttonClass} download="outclass-3-minute-check.png">Save card image</a>
      </div>
      <p className={status ? "mt-2 text-xs text-blue-200" : "sr-only"} role="status">{status}</p>
      {manualLink && (
        <input type="url" readOnly value={manualLink} aria-label="Link to copy" onFocus={(event) => event.currentTarget.select()}
          className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-200" />
      )}
    </div>
  );
}
