"use client";

import { ArrowUp, ArrowUpRight, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { SubjectGrades } from "@/lib/outclass/dashboard";
import { rankedPlacements } from "@/lib/outclass/otto";
import { outclassPath } from "@/lib/outclass/routing";
import { OttoMascot } from "./OttoMascot";

type StudyContext = {
  brandedHost: boolean;
  stage: "map" | "example" | "practice" | "result";
  title: string;
  skillId?: string;
  material?: string;
  correctCount?: number;
  totalCount?: number;
  grades?: SubjectGrades;
};
type Turn = { role: "user" | "assistant"; content: string };

export function OttoCompanionDrawer(props: StudyContext) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="oc-ask-otto" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <OttoMascot mood="welcome" size={32} /> Ask Otto
    </button>
    {open && <Chat {...props} close={() => setOpen(false)} />}
  </>;
}

function Chat({ brandedHost, stage, title, skillId, material, correctCount, totalCount, grades, close }: StudyContext & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const placements = useRef<Promise<SubjectGrades> | null>(null);
  const heading = useId();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retryable, setRetryable] = useState(false);
  const starters = ["Explain using my strongest subject", "Give me a real-world example",
    stage === "result" && correctCount !== (totalCount ?? 2) ? "Why did I miss this?" : stage === "practice" ? "Give me a small hint" : "What should I try next?"];

  useEffect(() => {
    dialog.current?.showModal();
    return () => request.current?.abort();
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [turns, busy, error]);

  async function respond(next: Turn[]) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    setRetryable(false);
    try {
      if (!grades && !placements.current) {
        // Lesson pages load placements only when a learner actually asks a question.
        placements.current = fetch(outclassPath("/onboarding/mobile", brandedHost), { signal: controller.signal, cache: "no-store" })
          .then(async r => r.ok ? (await r.json()).grades ?? {} : {}).catch(() => ({}));
      }
      const map = grades ?? await placements.current ?? {};
      // This alias of /api/outclass/companion receives the session cookie on the shared host.
      const response = await fetch(brandedHost ? "/api/outclass/companion" : "/outclass/api/companion", {
        method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companion_name: "Otto", skill_node_id: skillId ?? null,
          strengths: rankedPlacements(map).slice(0, 3),
          context: { stage, material: (material ?? title).slice(0, 1600), correct_count: correctCount, total_count: totalCount },
          turns: next.slice(-13) }),
      });
      const body = await response.json();
      if (!response.ok || typeof body.reply !== "string" || !body.reply.trim()) {
        setRetryable(response.status >= 500 || response.status === 429);
        setError(body.error || "Otto couldn’t finish that reply.");
        return;
      }
      setTurns([...next, { role: "assistant", content: body.reply }]);
    } catch {
      if (!controller.signal.aborted) { setError("Couldn’t reach Otto. Check your connection and try again."); setRetryable(true); }
    } finally {
      if (!controller.signal.aborted) { request.current = null; setBusy(false); }
    }
  }

  function send(value: string) {
    const content = value.trim();
    if (!content || request.current) return;
    // A failed send leaves a pending user turn. Replace it if the learner edits their question.
    const previous = turns.at(-1)?.role === "user" ? turns.slice(0, -1) : turns;
    const next: Turn[] = [...previous, { role: "user", content }];
    setTurns(next); setDraft(""); void respond(next);
  }

  return <dialog className="oc-otto-chat" ref={dialog} aria-labelledby={heading}
    onClose={event => { event.stopPropagation(); close(); }}>
    <div className="oc-chat-layout">
      <div className="oc-chat-header">
        <OttoMascot mood={busy ? "thinking" : "welcome"} size={62} />
        <div><small>AI study companion</small><h2 id={heading}>Ask Otto</h2></div>
        <button type="button" className="oc-chat-close" aria-label="Close Ask Otto" onClick={() => dialog.current?.close()} autoFocus><X size={20} /></button>
      </div>
      <div className="oc-chat-scroll">
        <div className="oc-chat-topic">{title}</div>
        {!turns.length && <><p className="oc-chat-prompt">What would you like to unpack?</p>
          <div className="oc-chat-starters">{starters.map(text =>
            <button key={text} onClick={() => send(text)}>{text}<ArrowUpRight size={16} /></button>)}</div></>}
        <div role="log" aria-label="Conversation" aria-live="polite">{turns.map((turn, i) =>
          <div className="oc-chat-turn" data-role={turn.role} key={i}>
            <strong>{turn.role === "user" ? "You" : "Otto"}</strong><p>{turn.content}</p>
          </div>)}</div>
        {busy && <p role="status">Otto is thinking…</p>}
        {error && <div className="oc-chat-error" role="alert">{error} {retryable &&
          <button className="oc-inline-link" onClick={() => void respond(turns)}>Try again</button>}</div>}
        <div ref={end} />
      </div>
      <div className="oc-chat-bottom">
        <p>Sending shares your question, learning context and strengths with OpenAI. <a href={outclassPath("/privacy", brandedHost)} target="_blank" rel="noreferrer">Privacy</a></p>
        <form onSubmit={event => { event.preventDefault(); send(draft); }}>
          <input autoComplete="off" aria-label="Study question" placeholder="Ask a study question…" maxLength={2000} value={draft} onChange={e => setDraft(e.target.value)} />
          <button disabled={busy || !draft.trim()} aria-label="Send question"><ArrowUp size={19} /></button>
        </form>
      </div>
    </div>
  </dialog>;
}
