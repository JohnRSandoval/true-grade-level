"use client";

import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, CircleDashed, CircleHelp, Lightbulb, ScanLine, ShieldCheck } from "lucide-react";
import { outclassPath } from "@/lib/outclass/routing";
import type { WorkReviewResult } from "@/lib/outclass/work-review/contract";
import { OttoMascot } from "../otto/OttoMascot";
import { PhotoEditor } from "./PhotoEditor";
import type { LessonResponse } from "./PhotoLessonPlayer";
import "./work-review.css";

const PhotoLessonPlayer = lazy(() => import("./PhotoLessonPlayer"));

type Mode = "review" | "lesson";
type Props = { brandedHost: boolean; skillId?: string; title?: string; enabled: boolean; initialMode?: Mode };

function SelfCheck() {
  return <section className="wr-self oc-card">
    <OttoMascot mood="encouraging" size={78} />
    <div>
      <h2>Check your work on paper</h2>
      <p>Photo tools are off for this profile. You can still find the first step that needs another look.</p>
      {[
        "Cover your answer and read the problem again. What are you trying to find?",
        "Uncover one line at a time. Can you explain what changed and why?",
        "Redo the first step you’re unsure about. Check the result against the original problem.",
      ].map(step => <label key={step}><input type="checkbox" />{step}</label>)}
    </div>
  </section>;
}

const verdicts = {
  correct: { label: "Looks right", Icon: CheckCircle2 },
  first_error: { label: "First step to revisit", Icon: ScanLine },
  unclear: { label: "Hard to read", Icon: CircleHelp },
  not_checked: { label: "Not checked yet", Icon: CircleDashed },
};

const headings = {
  complete: "Your steps check out",
  on_track: "You’re on the right track",
  needs_clarity: "Let’s get a clearer view",
  first_error: "Start with one correction",
};

function Feedback({ review, edit, restart }: {
  review: WorkReviewResult; edit: () => void; restart: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const unclear = review.status === "needs_clarity";
  useEffect(() => { heading.current?.focus(); }, []);
  return <section className="wr-panel wr-feedback">
    <div className="wr-intro">
      <OttoMascot mood={review.status === "complete" ? "celebrating" : "encouraging"} size={68} />
      <h2 tabIndex={-1} ref={heading}>{headings[review.status]}</h2>
    </div>
    {review.strength && <p className="wr-strength"><strong>What worked</strong>{review.strength}</p>}
    {review.steps.length > 0 && <div>
      <h3>What Otto read</h3>
      <ol>
        {review.steps.map(({ work, verdict, feedback }, index) => {
          const { Icon, label } = verdicts[verdict];
          return <li key={index} data-verdict={verdict}>
            <span><Icon size={16} /> Step {index + 1} · {label}</span>
            <strong>{work}</strong>
            {feedback && <p>{feedback}</p>}
          </li>;
        })}
      </ol>
    </div>}
    {unclear ? <div className="wr-hint">
      <h3>Try another photo</h3>
      <p>{review.next_step}</p>
      {review.question && <p>{review.question}</p>}
    </div> : <div className="wr-hint">
      <h3>Try it on paper</h3>
      <p>{review.question}</p>
      <details>
        <summary><Lightbulb size={17} />{review.status === "complete" ? "Take it further" : "See a hint"}<ChevronDown size={16} /></summary>
        <p>{review.next_step}</p>
      </details>
    </div>}
    <small>Otto is an AI tutor and can misread handwriting. Compare each line with your paper.</small>
    <div className="wr-actions">
      <button type="button" className="oc-button oc-button--primary" onClick={restart}>Try a new photo</button>
      <button type="button" className="oc-inline-link" onClick={edit}>Edit and retry</button>
    </div>
  </section>;
}

export function WorkReview(props: Props) {
  return <div className="wr">{props.enabled ? <Workspace {...props} /> : <SelfCheck />}</div>;
}

function Workspace({ brandedHost, skillId, title, initialMode = "review" }: Props) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const building = mode === "lesson";
  const [photo, setPhoto] = useState("");
  const [question, setQuestion] = useState("");
  const [consent, setConsent] = useState(false);
  const [editing, setEditing] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [sending, setSending] = useState(false);
  const [review, setReview] = useState<WorkReviewResult | null>(null);
  const [course, setCourse] = useState<LessonResponse | null>(null);
  const [correcting, setCorrecting] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => { if (correcting && !course) note.current?.focus(); }, [correcting, course]);
  const ready = Boolean(photo && consent && !editing && !preparing && !sending);

  function changePhoto(image: string) {
    setPhoto(image);
    setEditing(false);
    setConsent(false);
    setError("");
  }

  function retry(clear: boolean) {
    setCorrecting(!clear && !!course);
    setCourse(null);
    setReview(null);
    if (clear) { changePhoto(""); setQuestion(""); }
    workspace.current?.focus();
    workspace.current?.scrollIntoView({ block: "start" });
  }

  async function send() {
    if (!ready || request.current) return;
    setError("");
    setConsent(false);
    setSending(true);
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch(brandedHost ? "/api/outclass/work-review" : "/outclass/api/work-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: photo, skill_node_id: skillId, question: question.trim() || undefined, consent: true,
          ...(building && { mode: "lesson" }) }),
        signal: controller.signal,
      });
      const data: Partial<LessonResponse> & { review?: WorkReviewResult; error?: string } = await response.json();
      if (response.ok && building && data.lesson) setCourse({ lesson: data.lesson, matchedSkill: data.matchedSkill });
      else if (response.ok && !building && data.review) setReview(data.review);
      else setError(data.error || "Otto couldn’t read this photo. Please try again.");
    } catch {
      setError("Couldn’t reach Otto. Check your connection and try again.");
    } finally {
      request.current = null;
      setSending(false);
    }
  }

  return <div className="wr-container" ref={workspace} tabIndex={-1}>
    {!review && !course && <div className="wr-modes" role="group" aria-label="What should Otto do?">
      {(["review", "lesson"] as const).map(value => (
        <button key={value} type="button" disabled={sending || preparing || editing} aria-pressed={mode === value}
          onClick={() => {
            if (mode === value) return;
            setMode(value);
            setConsent(false);
            setCorrecting(false);
            setError("");
          }}>
          {value === "review" ? <><ScanLine size={18} /> Review my steps</> : <><BookOpen size={18} /> Build a lesson</>}
        </button>
      ))}
    </div>}
    {course ? <Suspense fallback={<p role="status">Opening your lesson…</p>}>
      <PhotoLessonPlayer {...course} brandedHost={brandedHost} photo={photo} edit={() => retry(false)} restart={() => retry(true)} />
    </Suspense> : <div className="wr-workspace oc-card">
    {review ? <>
      <figure className="wr-sent">
        <div className="wr-stage"><img src={photo} alt="Work submitted for review" /></div>
        {question.trim() && <figcaption><strong>Your question</strong>{question.trim()}</figcaption>}
      </figure>
      <Feedback review={review} restart={() => retry(true)} edit={() => retry(false)} />
    </> : <>
      <PhotoEditor lesson={building} disabled={preparing || sending} photo={photo} editing={editing} onChange={changePhoto}
        onEdit={value => { setEditing(value); setConsent(false); }} onPrepare={setPreparing} />
      <section className="wr-panel">
        <div className="wr-intro">
          <OttoMascot size={72} mood={sending ? "thinking" : "welcome"} />
          <div>
            <h2>{sending ? "Otto is reading your work" : building ? "Learn with Otto" : "Ask Otto"}</h2>
            <p>{building ? "Check what Otto read, then try new examples and practice questions based on your page."
              : title || "Find the first step to revisit and get a hint for what to try next."}</p>
            {title && building && <small>{title}</small>}
          </div>
        </div>
        <label className="wr-question">
          <span>{correcting ? "What did Otto misread?" : building ? "What should Otto focus on?" : "Problem or question"} <small>Optional</small></span>
          <textarea ref={note} value={question} rows={3} maxLength={1200} disabled={sending} autoComplete="off" spellCheck={false}
            placeholder={correcting ? "For example, the second line says 2x." : building ? "For example, help me with the questions I missed on fractions."
              : "What were you asked to do? Where did you get stuck?"}
            onChange={event => { setQuestion(event.target.value); setConsent(false); }} />
        </label>
        <div className="wr-privacy">
          <ShieldCheck size={20} />
          <p>Remove names, faces, school details and other personal information. Only share the part you want to study.</p>
        </div>
        <label className="wr-consent">
          <input type="checkbox" checked={consent} disabled={!photo || preparing || editing || sending}
            onChange={event => setConsent(event.target.checked)} />
          <span>This is my own work. I agree to send this photo{skillId ? ", the topic," : ""} and any text I add to OpenAI for {building ? "a lesson" : "feedback"}.</span>
        </label>
        {error && <p role="alert" className="wr-error">{error}</p>}
        <button type="button" disabled={!ready} className="oc-button oc-button--primary" onClick={send}>
          <span role="status">{sending ? (building ? "Building your lesson…" : "Reviewing your work…")
            : preparing ? "Preparing photo…" : editing ? "Finish cropping first" : building ? "Send and build lesson" : "Send for review"}</span>
          {!sending && <ArrowRight size={18} />}
        </button>
      </section>
    </>}
    </div>}
  </div>;
}
