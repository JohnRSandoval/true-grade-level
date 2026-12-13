"use client";

import { track } from "@/lib/outclass/analytics";

import { ArrowUp, ArrowUpRight, BookOpen, Route, ChartSpline, FlaskConical, Gamepad2, Maximize2, Minimize2, X } from "lucide-react";
import React, { useEffect, useId, useRef, useState } from "react";
import type { SubjectGrades } from "@/lib/outclass/dashboard";
import { labForSkill, labs } from "@/lib/outclass/labs/catalog";
import { tutorStarters } from "@/lib/outclass/tutor";
import { outclassPath } from "@/lib/outclass/routing";
import { OttoMascot } from "./OttoMascot";

import dynamic from "next/dynamic";
import { activityTopic, browseTopics, chatMessage, chatTopicRequest, type Turn, type PlanSelection } from "./chat-message";
import { useOttoPhotos, PhotoPreview } from "./OttoPhotos";
import { useOttoVoice } from "./OttoVoice";
import { OttoLabMenu, OttoTopics } from "./OttoTopics";
import type { TopicAction, TopicChoice, TopicDeck, TopicRequest } from "@/lib/outclass/topic-chat";

const InlineLab = dynamic(() => import("../labs/LabWorkbench").then(m => m.InlineLab));
const OttoPlan = dynamic(() => import("./OttoPlan").then(m => m.OttoPlan));

const OttoMarkdown = dynamic(() => import("./OttoMarkdown").then(m => m.OttoMarkdown));
const OttoActivity = dynamic(() => import("./OttoActivity").then(m => m.OttoActivity));
const tools = [
  { kind: "graph", label: "Graph", Icon: ChartSpline, prompt: "Show an interactive graph with a slider" },
  { kind: "game", label: "Game", Icon: Gamepad2, prompt: "Make a short practice game" },
  { kind: "plan", label: "Plan", Icon: Route, prompt: "Make a personalized study plan" },
  { kind: "lesson", label: "Lesson", Icon: BookOpen, prompt: "Teach me with an interactive mini-lesson" },
] as const;

type StudyContext = {
  suggestions?: string[];
  resultTopic?: TopicChoice;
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

export function OttoCompanionDrawer(props: StudyContext) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="oc-ask-otto" aria-haspopup="dialog" onClick={() => { track("otto_open"); setOpen(true); }}>
      <OttoMascot mood="welcome" size={32} /> Ask Otto
    </button>
    {open && <Chat {...props} close={() => setOpen(false)} />}
  </>;
}

function Chat({ brandedHost, suggestions, resultTopic, canReviewWork, stage, title, skillId, material, correctCount, totalCount, close }: StudyContext & { close: () => void }) {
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
  // The learner can ask about an older board after starting another lab.
  // Only keep its turn index locally, and only while the draft exists.
  const draftLab = useRef<number | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retryable, setRetryable] = useState(false);
  const [media, setMedia] = useState(canReviewWork === true);
  const photos = useOttoPhotos();
  const voice = useOttoVoice({ brandedHost, onTranscript: text => {
    track("otto_dictation", { method: "voice" });
    setDraft(previous => previous.trim() ? previous.trimEnd() + " " + text : text);
    composer.current?.focus();
  } });
  const edits = useRef(new Map<Turn, PlanSelection>());
  const endpoint = brandedHost ? "/api/outclass/companion" : "/outclass/api/companion";
  useEffect(() => {
    if (canReviewWork !== undefined) { setMedia(canReviewWork); return; }
    const controller = new AbortController();
    void fetch(endpoint + "/voice", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(result => { if (!controller.signal.aborted) setMedia(result?.allowed === true); })
      .catch(() => {});
    return () => controller.abort();
  }, [canReviewWork, endpoint]);

  const last = turns.at(-1);
  // The assessment suggestion is a local shortcut. Keep it out of the chat
  // history and only switch activities after an explicit choice for this skill.
  const resultChoice = stage === "result" ? resultTopic : undefined;
  const openingResult = !!resultChoice && !turns.length;
  const idleComposer = !draft && !tool && !photos.images.length && !voice.active;
  const choosingTopic = (openingResult || !!last?.topics?.choices.length || !!last?.labChoices?.length) && idleComposer;
  const currentTopic = idleComposer ? activityTopic(turns, resultChoice) : undefined;
  const starters = suggestions ?? tutorStarters(stage, correctCount, totalCount);
  const prompts = stage === "map" && !skillId && !suggestions ? [...starters, "Explore math labs"] : starters;

  useEffect(() => {
    dialog.current?.showModal();
    return () => request.current?.abort();
  }, []);
  useEffect(() => {
    if (openingResult) return;
    if (last?.role === "assistant") {
      const card = newest.current?.querySelector(".oc-topic-activity");
      (card ?? newest.current)?.scrollIntoView({ block: "start" });
    } else end.current?.scrollIntoView({ block: "nearest" });
  }, [openingResult, last?.role, turns.length, busy, error]);
  useEffect(() => {
    const field = composer.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = field.scrollHeight + "px";
  }, [draft, expanded]);

  async function respond(next: Turn[]) {
    if (request.current) return;
    const controller = new AbortController();
    track("otto_message", { method: next.at(-1)?.photos?.length ? "photos" : "text" });
    request.current = controller;
    setBusy(true);
    setError("");
    setRetryable(false);
    try {
      // This alias of /api/outclass/companion receives the session cookie on the shared host.
      const response = await fetch(endpoint, {
        method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json", "X-Outclass-Chat": "interactive" },
        body: JSON.stringify({ companion_name: "Otto", skill_node_id: skillId ?? null,
          strengths: [],
          context: { stage, material: (material ?? title).slice(0, 1600), correct_count: correctCount, total_count: totalCount },
          ...chatMessage(next, edits.current) }),
      });
      const body = await response.json();
      if (!response.ok || typeof body.reply !== "string" || !body.reply.trim()) {
        track("otto_error");
        setRetryable(response.status >= 500 || response.status === 429);
        setError(body.error || "Otto couldn’t finish that reply.");
        return;
      }
      track("otto_reply");
      setTurns([...next, { role: "assistant", content: body.reply, activity: body.activity, retryRounds: body.retryRounds,
        prediction: body.prediction, plan: body.plan, topics: body.topics, labChoices: body.labChoices, lab: body.lab, guide: body.source === "guide" }]);
    } catch {
      if (!controller.signal.aborted) { track("otto_error"); setError("Couldn’t reach Otto. Check your connection and try again."); setRetryable(true); }
    } finally {
      if (!controller.signal.aborted) { request.current = null; setBusy(false); }
    }
  }

  const limit = tool ? 1900 : 2000;
  const tooLong = draft.length > limit;
  const attached = media && photos.images.length > 0;
  const blocked = busy || voice.active || !photos.ready;
  function append(turn: Turn) {
    if (request.current) return;
    const previous = last?.role === "user" ? turns.slice(0, -1) : turns;
    // Release full-size photos after the learner moves to another question.
    const next = [...previous.map(t => t.photos ? { ...t, photos: undefined } : t), turn];
    setTurns(next);
    void respond(next);
  }

  // An explicit card action never attaches a partially written draft or any
  // photos in the composer. They remain there until the learner sends them.
  function startTopic(choice: TopicChoice, kind: TopicAction) {
    const label = { game: "Play a game", lab: "Open a math lab", graph: "Show a graph", lesson: "Start a lesson", plan: "Make a study plan" };
    const topicRequest: TopicRequest = { kind, slug: choice.slug };
    const content = label[kind] + " · " + choice.title;
    append({ role: "user", topicRequest, content });
  }

  function draftQuestion(text: string, labIndex?: number) {
    const next = draft.trim() ? draft.trimEnd() + "\n" + text : text;
    if (next.length > 2000) {
      setError("Send or shorten your draft before adding this question.");
      setRetryable(false);
    } else {
      draftLab.current = labIndex;
      setDraft(next);
      setTool(null);
      setError("");
    }
    composer.current?.focus();
  }

  function moreTopics(deck: TopicDeck, allSubjects: boolean) {
    append({ role: "user", content: allSubjects ? "Explore all subjects" : "Show me more topics",
      topicRequest: browseTopics(turns, allSubjects ? undefined : deck.subject) });
  }

  function send(value: string) {
    if (blocked || value.length > limit || request.current) return;
    const topic = value.trim() || (attached ? "the work in these photos" : turns.length ? "what we just discussed" :
      stage === "map" && !skillId ? (tool?.label === "Graph" ? "a math skill I’m ready to explore" : "a skill I’m ready to explore") : title);
    const content = tool ? tool.prompt + " about " + topic : value.trim() ||
      (attached ? "Walk me through this work and help me find my next step." : "");
    if (!content || content.length > 2000) return;
    const topicRequest = stage !== "practice" && !tool && !attached ? chatTopicRequest(turns, content, resultChoice) : undefined;
    append({ role: "user", content, topicRequest, makePlan: tool?.kind === "plan", returnLab: draftLab.current,
      ...(attached && { photos: photos.images, pageCount: photos.images.length }) });
    draftLab.current = undefined;
    setDraft(""); setTool(null); photos.replace([]);
  }

  function editLast() {
    const last = turns.at(-1);
    if (!last || last.role !== "user" || request.current || draft || attached || photos.preparing) return;
    setTurns(turns.slice(0, -1));
    draftLab.current = last.returnLab;
    setDraft(last.content); setTool(null); photos.replace(last.photos ?? []);
    setError(""); setRetryable(false); composer.current?.focus();
  }

  return <dialog className="oc-otto-chat" data-expanded={expanded} ref={dialog} aria-labelledby={heading}
    onDragOver={event => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); }}
    onDrop={event => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      if (media) void photos.add(event.dataTransfer.files);
    }}
    onClose={event => { event.stopPropagation(); close(); }}>
    <div className="oc-chat-layout">
      <div className="oc-chat-header">
        <OttoMascot mood={voice.speaking ? "waving" : voice.active ? "curious" : busy && turns.at(-1)?.photos ? "focused" : busy ? "thinking" : error ? "encouraging" : tool ? "curious" : turns.at(-1)?.activity ? "cheering" : "welcome"} size={62} />
        <div><small>AI study companion</small><h2 id={heading}>Ask Otto</h2></div>
        <button type="button" className="oc-chat-expand" aria-label={expanded ? "Narrow chat" : "Expand chat"} onClick={() => setExpanded(!expanded)}>
          {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
        <button type="button" className="oc-chat-close" aria-label="Close Ask Otto" onClick={() => dialog.current?.close()} autoFocus><X size={20} /></button>
      </div>
      <div className="oc-chat-scroll">
        <div className="oc-chat-topic">{title}</div>
        {resultChoice && <OttoTopics deck={{ choices: [resultChoice], more: false }} disabled={busy || voice.active}
          onChoose={() => {}} onMore={() => {}} onStart={startTopic} />}
        {!turns.length && <><p className="oc-chat-prompt">{attached ? "What should we look at together?" : tool ? tool.label + " with Otto" : "What would you like help with?"}</p>
          {attached || tool || draft || voice.active ? <p className="oc-chat-hint">{attached
            ? "Point out the step you’re stuck on, or send the photos and I’ll help you find where to start."
            : tool?.label === "Plan" ? "Tell me your goal and how much time you have each week. You can change the plan before saving it."
            : tool ? "Name a topic or let me choose one from your skill map."
            : "Tell me what you’ve tried so far. We can work through the next step together."}</p> : <>
          <div className="oc-chat-starters">{prompts.map(text =>
            <button key={text} disabled={blocked} onClick={() => send(text)}>{text}<ArrowUpRight size={16} /></button>)}</div></>}</>}
        <div role="log" aria-label="Conversation" aria-live="polite">{turns.map((turn, i) =>
          <div className="oc-chat-turn" data-role={turn.role} key={i} ref={i === turns.length - 1 ? newest : null}>
            <strong>{turn.role === "user" ? "You" : turn.guide ? "Study guide · AI unavailable" : "Otto"}</strong>
            {turn.role === "assistant" ? <OttoMarkdown text={turn.content} /> : <p>{turn.content}</p>}
            {turn.photos ? <div className="oc-chat-pages">{turn.photos.map((image, page) =>
              <PhotoPreview key={page} image={image} page={page} />)}</div> :
              turn.pageCount ? <small>{turn.pageCount} {turn.pageCount === 1 ? "photo" : "photos"} · Previous message</small> : null}
            {turn.labChoices && <OttoLabMenu choices={turn.labChoices} onStart={startTopic} disabled={busy || voice.active} />}
            {turn.topics && <OttoTopics deck={turn.topics} selected={turn.selectedTopic} disabled={busy || voice.active}
              onChoose={choice => setTurns(previous => previous.map((item, index) =>
                i === index ? { ...item, selectedTopic: choice.slug } : item))}
              onStart={startTopic} onMore={all => moreTopics(turn.topics!, all)} />}
            {turn.role === "assistant" && media && !turn.guide && voice.speakButton(i, turn.topics
              ? [turn.content, ...turn.topics.choices.map(c => c.title + ". " + c.reason
                + (c.game ? " Play " + c.game.title + " in " + c.game.rounds + " rounds." : ""))].join(" ")
              : turn.labChoices ? [turn.content, ...turn.labChoices.map(c => labs.find(l => l.key === labForSkill(c.slug))?.title)].join(". ")
              : turn.content)}
            {turn.role === "assistant" && turns[i - 1]?.returnLab !== undefined && <button className="oc-inline-link" type="button" onClick={() => {
                const goal = document.getElementById(heading + "-lab-" + turns[i - 1].returnLab)?.querySelector("h4");
                goal?.focus({ preventScroll: true });
                goal?.scrollIntoView({ block: "start" });
              }}><FlaskConical size={16} aria-hidden />Back to my lab</button>}
            {(turn.plan || turn.activity || turn.lab) && <div id={turn.lab ? heading + "-lab-" + i : undefined}
              className={turns[i - 1]?.topicRequest ? "oc-topic-activity" : undefined}>
              {turn.plan && <OttoPlan plan={turn.plan} brandedHost={brandedHost} onChange={(goal, minutes) =>
                edits.current.set(turn, { title: goal.title, slug: goal.slug, minutes })} />}
              {turn.lab && <InlineLab labKey={turn.lab.key} onTellOtto={text => draftQuestion(text, i)} />}
              {turn.activity && <OttoActivity activity={turn.activity} retryRounds={turn.retryRounds} prediction={turn.prediction}
                onTellOtto={draftQuestion} />}
            </div>}
          </div>)}</div>
        {busy && <p role="status">{last?.pageCount ? "Otto is reading your work…" :
          last?.topicRequest?.kind === "browse" ? "Otto is finding new topics…" :
          last?.topicRequest?.kind === "labs" ? "Otto is finding math labs…" :
          last?.topicRequest?.kind === "lab" ? "Otto is setting up your lab…" :
          last?.topicRequest?.kind === "game" ? "Otto is setting up your game…" :
          last?.topicRequest?.kind === "lesson" ? "Otto is preparing your lesson…" :
          last?.makePlan || last?.topicRequest?.kind === "plan" ? "Otto is building your plan…" : "Otto is thinking…"}</p>}
        {error && <div className="oc-chat-error" role="alert">{error} {retryable &&
          <button className="oc-inline-link" disabled={blocked} onClick={() => void respond(turns)}>Try again</button>}{" "}
          {!draft && !attached && !photos.preparing && !voice.active &&
            <button className="oc-inline-link" onClick={editLast}>Edit question</button>}</div>}
        <div ref={end} />
      </div>
      <div className="oc-chat-bottom" data-recording={voice.active}>
        {!choosingTopic && <div className="oc-chat-tools" role="group"
          aria-label={currentTopic ? "Try another activity for " + currentTopic.title : "Choose an activity"}>
          {currentTopic?.subject === "math" && !last?.lab && labForSkill(currentTopic.slug) &&
            <button type="button" title={"Lab · " + currentTopic.title} onClick={() => startTopic(currentTopic, "lab")}>
              <FlaskConical size={16} aria-hidden />Lab
            </button>}
          {tools.map(option => {
            if (currentTopic && (option.kind === last?.activity?.kind || (option.kind === "plan" && last?.plan)
              || (option.kind === "graph" && !currentTopic.graph))) return null;
            return <button type="button" key={option.label} aria-pressed={currentTopic ? undefined : tool === option}
              title={currentTopic ? option.label + " · " + currentTopic.title : undefined}
              onClick={() => {
                if (currentTopic) return startTopic(currentTopic, option.kind);
                setTool(tool === option ? null : option); composer.current?.focus();
              }}>
              <option.Icon size={16} aria-hidden />{option.label}
            </button>;
          })}
          {media && photos.trigger}
        </div>}
        {tooLong && <p role="alert">Shorten your message by {draft.length - limit} characters before sending.</p>}
        {tool && !tooLong && !voice.active && <p className="oc-chat-mode">{tool.prompt}. {attached ? "Otto will use your photos." : "Add a topic or send to let Otto choose."}</p>}
        {media && !voice.active && photos.tray}
        {media && voice.recordingPanel}
        <form onSubmit={event => { event.preventDefault(); send(draft); }}>
          {media && choosingTopic && photos.trigger}
          <textarea rows={1} ref={composer} autoComplete="off" aria-label="Study question"
            placeholder={attached ? "Ask about the photos…" : tool ? "Choose a topic (optional)" : "Ask Otto anything…"}
            onPaste={e => {
              if (!media || !e.clipboardData.files.length) return;
              e.preventDefault(); void photos.add(e.clipboardData.files);
            }}
            maxLength={limit} value={draft} onChange={e => {
              if (!e.target.value.trim()) draftLab.current = undefined;
              setDraft(e.target.value);
            }}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft); }
            }} />
          {media && voice.recordButton}
          <button type="submit" disabled={blocked || (!draft.trim() && !tool && !attached) || tooLong} aria-label="Send question"><ArrowUp size={19} /></button>
        </form>
        <p>Sending shares recent chat, activity and strengths with our AI provider. <a href={outclassPath("/privacy", brandedHost)} target="_blank" rel="noreferrer">Privacy</a></p>
      </div>
    </div>
  </dialog>;
}
