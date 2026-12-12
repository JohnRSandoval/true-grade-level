"use client";

import { useState } from "react";
import { Download, Link2, Users } from "lucide-react";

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
      setStatus(kind === "challenge" ? "Challenge link copied." : "Example link copied.");
    } catch {
      setStatus("Copy this link to share it.");
      setManualLink(url.href);
    }
  }

  return (
    <div className="mt-3">
      <div className="tgl-demo-links">
        <button type="button" onClick={() => void copy("share")} aria-label="Share example map">
          <Link2 className="h-4 w-4" aria-hidden="true" /> Share
        </button>
        <button type="button" onClick={() => void copy("challenge")} aria-label="Challenge a friend">
          <Users className="h-4 w-4" aria-hidden="true" /> Challenge
        </button>
        <a href={"/api/og?" + new URLSearchParams({ slug: token, download: "1", ...(versus && { vs: versus }) })}
          download="outclass-3-minute-check.png" aria-label="Download map">
          <Download className="h-4 w-4" aria-hidden="true" /> Download
        </a>
      </div>
      <p className={status ? "mt-2 text-xs text-blue-700" : "sr-only"} role="status">{status}</p>
      {manualLink && (
        <input type="url" readOnly value={manualLink} aria-label="Link to copy" onFocus={(event) => event.currentTarget.select()}
          className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0e1c43]" />
      )}
    </div>
  );
}
