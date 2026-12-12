"use client";

import { ArrowUp, ArrowUpRight, BookOpen, Camera, ChartSpline, Gamepad2, Maximize2, Minimize2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { SubjectGrades } from "@/lib/outclass/dashboard";
import { tutorStarters } from "@/lib/outclass/tutor";
import { outclassPath } from "@/lib/outclass/routing";
import { OttoMascot } from "./OttoMascot";

import dynamic from "next/dynamic";
import type { OttoActivityData } from "@/lib/outclass/otto-activity";

const OttoMarkdown = dynamic(() => import("./OttoMarkdown").then(m => m.OttoMarkdown));
const OttoActivity = dynamic(() => import("./OttoActivity").then(m => m.OttoActivity));
const tools = [
  { label: "Graph", Icon: ChartSpline, prompt: "Show an interactive graph with a slider" },
  { label: "Game", Icon: Gamepad2, prompt: "Make a short practice game" },
  { label: "Lesson", Icon: BookOpen, prompt: "Teach me with an interactive mini-lesson" },
];

type StudyContext = {
  suggestions?: string[];
  canReviewWork?: boolean;
  brandedHost: boolean;
  stage: "map" | "example" | "practice" | "result";
  title: string;
  skillId?: string;
  material?: string;
  correctCount?: number;
  totalCount?: number;
  grades?: SubjectGrades;
};
type Turn = { role: "user" | "assistant"; content: string; guide?: boolean; activity?: OttoActivityData };

export function OttoCompanionDrawer(props: StudyContext) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="oc-ask-otto" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <OttoMascot mood="welcome" size={32} /> Ask Otto
    </button>
    {open && <Chat {...props} close={() => setOpen(false)} />}
  </>;
}

function Chat({ brandedHost, suggestions, canReviewWork, stage, title, skillId, material, correctCount, totalCount, close }: StudyContext & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const newest = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [tool, setTool] = useState<(typeof tools)[number] | null>(null);
  const request = useRef<AbortController | null>(null);
  const heading = useId();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retryable, setRetryable] = useState(false);
  const starters = suggestions ?? tutorStarters(stage, correctCount, totalCount);

  useEffect(() => {
    dialog.current?.showModal();
    return () => request.current?.abort();
  }, []);
  useEffect(() => {
    if (turns.at(-1)?.role === "assistant") newest.current?.scrollIntoView({ block: "start" });
    else end.current?.scrollIntoView({ block: "nearest" });
  }, [turns, busy, error]);
  useEffect(() => {
    const field = composer.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = field.scrollHeight + "px";
  }, [draft, expanded]);

  async function respond(next: Turn[]) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    setRetryable(false);
    try {
      // This alias of /api/outclass/companion receives the session cookie on the shared host.
      const response = await fetch(brandedHost ? "/api/outclass/companion" : "/outclass/api/companion", {
        method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json", "X-Outclass-Chat": "interactive" },
        body: JSON.stringify({ companion_name: "Otto", skill_node_id: skillId ?? null,
          strengths: [],
          context: { stage, material: (material ?? title).slice(0, 1600), correct_count: correctCount, total_count: totalCount },
          turns: next.slice(-13).map(({ role, content, activity }) => {
            if (!activity) return { role, content };
            const details = activity.kind === "graph" ? activity : activity.kind === "game"
              ? activity.rounds.map(r => r.prompt) : activity.steps.map(s => [s.heading, s.check?.prompt]);
            return { role, content: (content + "\n[" + activity.kind + " · " + activity.title + "] " + JSON.stringify(details)).slice(0, 2000) };
          }) }),
      });
      const body = await response.json();
      if (!response.ok || typeof body.reply !== "string" || !body.reply.trim()) {
        setRetryable(response.status >= 500 || response.status === 429);
        setError(body.error || "Otto couldn’t finish that reply.");
        return;
      }
      setTurns([...next, { role: "assistant", content: body.reply, activity: body.activity, guide: body.source === "guide" }]);
    } catch {
      if (!controller.signal.aborted) { setError("Couldn’t reach Otto. Check your connection and try again."); setRetryable(true); }
    } finally {
      if (!controller.signal.aborted) { request.current = null; setBusy(false); }
    }
  }

  const tooLong = tool !== null && draft.length > 1900;
  function send(value: string) {
    if (tool && value.length > 1900) return;
    const topic = value.trim() || (turns.length ? "what we just discussed" :
      stage === "map" && !skillId ? (tool?.label === "Graph" ? "a math skill I’m ready to explore" : "a skill I’m ready to explore") : title);
    const content = tool ? tool.prompt + " about " + topic : value.trim();
    if (!content || content.length > 2000 || request.current) return;
    // A failed send leaves a pending user turn. Replace it if the learner edits their question.
    const previous = turns.at(-1)?.role === "user" ? turns.slice(0, -1) : turns;
    const next: Turn[] = [...previous, { role: "user", content }];
    setTurns(next); setDraft(""); setTool(null); void respond(next);
  }

  return <dialog className="oc-otto-chat" data-expanded={expanded} ref={dialog} aria-labelledby={heading}
    onClose={event => { event.stopPropagation(); close(); }}>
    <div className="oc-chat-layout">
      <div className="oc-chat-header">
        <OttoMascot mood={busy ? "thinking" : error ? "encouraging" : tool ? "curious" : turns.at(-1)?.activity ? "cheering" : "welcome"} size={62} />
        <div><small>AI study companion</small><h2 id={heading}>Ask Otto</h2></div>
        <button type="button" className="oc-chat-expand" aria-label={expanded ? "Narrow chat" : "Expand chat"} onClick={() => setExpanded(!expanded)}>
          {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
        <button type="button" className="oc-chat-close" aria-label="Close Ask Otto" onClick={() => dialog.current?.close()} autoFocus><X size={20} /></button>
      </div>
      <div className="oc-chat-scroll">
        <div className="oc-chat-topic">{title}</div>
        {!turns.length && <><p className="oc-chat-prompt">What would you like help with?</p>
          <div className="oc-chat-starters">{starters.map(text =>
            <button key={text} onClick={() => send(text)}>{text}<ArrowUpRight size={16} /></button>)}</div></>}
        <div role="log" aria-label="Conversation" aria-live="polite">{turns.map((turn, i) =>
          <div className="oc-chat-turn" data-role={turn.role} key={i} ref={i === turns.length - 1 ? newest : null}>
            <strong>{turn.role === "user" ? "You" : turn.guide ? "Study guide · AI unavailable" : "Otto"}</strong>
            {turn.role === "assistant" ? <OttoMarkdown text={turn.content} /> : <p>{turn.content}</p>}
            {turn.activity && <OttoActivity activity={turn.activity} onTellOtto={text => {
              setTool(null); setDraft(text.slice(0, 2000)); composer.current?.focus();
            }} />}
          </div>)}</div>
        {busy && <p role="status">Otto is thinking…</p>}
        {error && <div className="oc-chat-error" role="alert">{error} {retryable &&
          <button className="oc-inline-link" onClick={() => void respond(turns)}>Try again</button>}</div>}
        <div ref={end} />
      </div>
      <div className="oc-chat-bottom">
        <div className="oc-chat-tools" role="group" aria-label="Choose an activity">
          {tools.map(option => <button type="button" key={option.label} aria-pressed={tool === option}
            onClick={() => { setTool(tool === option ? null : option); composer.current?.focus(); }}>
            <option.Icon size={16} aria-hidden />{option.label}
          </button>)}
          {canReviewWork && <a href={outclassPath("/work-review?mode=lesson" + (skillId ? "&skill=" + skillId : ""), brandedHost)}
            target="_blank" rel="noreferrer" aria-label="Build a lesson from a photo in a new tab"><Camera size={16} aria-hidden />Photo</a>}
        </div>
        {tooLong && <p role="alert">Shorten the topic to 1,900 characters or turn off the activity to send your full message.</p>}
        {tool && !tooLong && <p className="oc-chat-mode">{tool.prompt}. Add a topic or send to let Otto choose.</p>}
        <form onSubmit={event => { event.preventDefault(); send(draft); }}>
          <textarea rows={1} ref={composer} autoComplete="off" aria-label="Study question"
            placeholder={tool ? "Choose a topic (optional)" : "Ask a question or choose an activity…"}
            maxLength={tool ? 1900 : 2000} value={draft} onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft); }
            }} />
          <button disabled={busy || (!draft.trim() && !tool) || tooLong} aria-label="Send question"><ArrowUp size={19} /></button>
        </form>
        <p>Sending shares your chat, current activity and strengths with our AI provider. <a href={outclassPath("/privacy", brandedHost)} target="_blank" rel="noreferrer">Privacy</a></p>
      </div>
    </div>
  </dialog>;
}
