"use client";

import { track } from "@/lib/outclass/analytics";

import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, CircleDashed, CircleHelp, Lightbulb, ScanLine, ShieldCheck } from "lucide-react";
import { jpegPrefix, maxLessonPhotos, type WorkReviewResult } from "@/lib/outclass/work-review/contract";
import type { PhotoLessonSet } from "@/lib/outclass/work-review/lesson-contract";
import { asPage, compressPages, type PhotoPage } from "./photo";
import type { Courses } from "./PhotoLessons";
import { OttoMascot } from "../otto/OttoMascot";
import { PhotoEditor } from "./PhotoEditor";
import type { LessonResponse } from "./PhotoLessonPlayer";
import "./work-review.css";

const PhotoLessons = lazy(() => import("./PhotoLessons"));

type Mode = "review" | "lesson";
type Props = {
  brandedHost: boolean; skillId?: string; title?: string; enabled: boolean; initialMode?: Mode;
  initialPhotos?: string[]; onPhotosClaimed?: () => void;
};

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

function Feedback({ review, edit, restart, practice }: {
  review: WorkReviewResult; edit: () => void; restart: () => void; practice: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const unclear = review.status === "needs_clarity";
  useEffect(() => { heading.current?.focus(); }, []);
  return <section className="wr-panel wr-feedback">
    <div className="wr-intro">
      <OttoMascot mood={review.status === "complete" ? "cheering" : unclear ? "curious" : "encouraging"} size={68} />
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
      {!unclear && <button type="button" className="oc-button oc-button--primary" onClick={practice}>
        <BookOpen size={18} /> {review.status === "first_error" ? "Practice this step" : "Build a lesson from this page"}
      </button>}
      <button type="button" className={unclear ? "oc-button oc-button--primary" : "oc-inline-link"} onClick={restart}>Try a new photo</button>
      <button type="button" className="oc-inline-link" onClick={edit}>Edit and retry</button>
    </div>
  </section>;
}

export function WorkReview(props: Props) {
  return <div className="wr">{props.enabled ? <Workspace {...props} /> : <SelfCheck />}</div>;
}

type ReviewResponse = Partial<PhotoLessonSet & LessonResponse> & { review?: WorkReviewResult; error?: string };
type SavedCourses = Courses & { version: number; pages: PhotoPage[]; question: string };

function Workspace({ brandedHost, skillId, title, initialMode = "review", initialPhotos = [], onPhotosClaimed }: Props) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const building = mode === "lesson";
  const [pages, setPages] = useState<PhotoPage[]>(() => initialPhotos
    .filter(photo => photo.startsWith(jpegPrefix + "/9j/")).slice(0, maxLessonPhotos).map(asPage));
  const [selected, setSelected] = useState(0);
  const [question, setQuestion] = useState("");
  const [consent, setConsent] = useState(false);
  const [editing, setEditing] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [sending, setSending] = useState(false);
  const [review, setReview] = useState<WorkReviewResult | null>(null);
  const [courses, setCourses] = useState<SavedCourses | null>(null);
  const [correcting, setCorrecting] = useState(false);
  const [error, setError] = useState(() => pages.length === initialPhotos.length ? "" :
    "Some photos couldn’t be added. Check the pages below before sending.");
  const request = useRef<AbortController | null>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLTextAreaElement>(null);
  const claimed = useRef(false);

  useEffect(() => {
    if (claimed.current || !initialPhotos.length) return;
    claimed.current = true;
    onPhotosClaimed?.();
  }, [initialPhotos, onPhotosClaimed]);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => { if (correcting) note.current?.focus(); }, [correcting]);

  const photo = pages[selected]?.image;
  const ready = Boolean(photo && consent && !editing && !preparing && !sending);
  const multiple = pages.length > 1;
  const shared = !multiple ? "this photo" : building ? "all " + pages.length + " pages" : "only page " + (selected + 1);
  const showEditor = !review && (!courses || correcting);

  function changePages(next: PhotoPage[], index: number) {
    setPages(next);
    setSelected(index);
    setEditing(false);
    setConsent(false);
    setError("");
  }

  function retry(clear: boolean, page = selected + 1) {
    setCorrecting(!clear && !!courses);
    setReview(null);
    if (clear) {
      setCourses(null);
      setQuestion("");
    }
    changePages(clear ? [] : pages, clear ? 0 : page - 1);
    workspace.current?.focus({ preventScroll: true });
    workspace.current?.scrollIntoView({ block: "start" });
  }

  function practiceReviewedPage() {
    const index = review?.steps.findIndex(step => step.verdict === "first_error") ?? -1;
    const location = multiple ? " on page " + (selected + 1) : "";
    setMode("lesson");
    setQuestion(index < 0 ? "Give me a fresh challenge using this skill" + location + "." :
      "Help me practice the idea behind step " + (index + 1) + location + " using new examples.");
    retry(false);
  }

  async function send() {
    if (!ready || request.current) return;
    setError("");
    setConsent(false);
    setSending(true);
    const controller = new AbortController();
    request.current = controller;
    try {
      const images = await compressPages(building ? pages.map(page => page.image) : [photo]);
      if (controller.signal.aborted) return;
      const response = await fetch(brandedHost ? "/api/outclass/work-review" : "/outclass/api/work-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(images.length > 1 ? { images } : { image: images[0] }),
          skill_node_id: skillId, question: question.trim() || undefined, consent: true,
          ...(building && { mode: "lesson" }) }),
        signal: controller.signal,
      });
      const data: ReviewResponse = await response.json();
      if (response.ok && building && (data.lessons?.length || data.lesson)) {
        track("photo_lesson_created", { page_count: images.length });
        const lessons = data.lessons?.length ? data.lessons : [{
          subject: "", pages: [1], lesson: data.lesson!, matchedSkill: data.matchedSkill ?? undefined,
        }];
        setCourses(previous => ({ lessons, unreadablePages: data.unreadablePages ?? [], images,
          version: (previous?.version ?? 0) + 1, pages, question }));
        setCorrecting(false);
      } else if (response.ok && !building && data.review) {
        setCourses(null);
        setCorrecting(false);
        track("work_review_complete");
        setReview(data.review);
      } else {
        const skipped = data.unreadablePages ?? [];
        if (skipped.length && pages[skipped[0] - 1]) setSelected(skipped[0] - 1);
        setError((skipped.length ? "Check " + (skipped.length > 1 ? "pages " : "page ") + skipped.join(", ") + ". " : "")
          + (data.error || "Otto couldn’t read your work. Please try again."));
      }
    } catch {
      setError("Couldn’t send your work. Check the photos and your connection, then try again.");
    } finally {
      request.current = null;
      setSending(false);
    }
  }

  return <div className="wr-container" ref={workspace} tabIndex={-1}>
    {courses && <div hidden={correcting}>
      <Suspense fallback={<p role="status">Opening your lesson…</p>}>
        <PhotoLessons key={courses.version} lessons={courses.lessons} images={courses.images}
          unreadablePages={courses.unreadablePages} brandedHost={brandedHost}
          edit={page => retry(false, page)} restart={() => retry(true)} />
      </Suspense>
    </div>}
    {showEditor && <div className="wr-modes" role="group" aria-label="What should Otto do?">
      {(["review", "lesson"] as const).map(value => (
        <button key={value} type="button" disabled={sending || preparing || editing} aria-pressed={mode === value}
          onClick={() => {
            if (mode === value) return;
            setMode(value);
            setConsent(false);
            setError("");
          }}>
          {value === "review" ? <><ScanLine size={18} /> Review my steps</> : <><BookOpen size={18} /> Build a lesson</>}
        </button>
      ))}
    </div>}
    {review && <div className="wr-workspace oc-card">
      <figure className="wr-sent">
        <div className="wr-stage"><img src={photo} alt="Work submitted for review" /></div>
        {multiple && <small>Reviewed page {selected + 1} of {pages.length}</small>}
        {question.trim() && <figcaption><strong>Your question</strong>{question.trim()}</figcaption>}
      </figure>
      <Feedback review={review} practice={practiceReviewedPage} restart={() => retry(true)} edit={() => retry(false)} />
    </div>}
    {showEditor && <div className="wr-workspace oc-card">
      <PhotoEditor lesson={building} disabled={preparing || sending} pages={pages} selected={selected}
        editing={editing} onChange={changePages} onEdit={value => { setEditing(value); setConsent(false); }}
        onPrepare={value => { setPreparing(value); setConsent(false); }} />
      <section className="wr-panel">
        <div className="wr-intro">
          <OttoMascot size={72} mood={sending ? "thinking" : editing || preparing ? "focused" : photo ? "encouraging" : "welcome"} />
          <div>
            <h2>{sending ? "Otto is reading your work" : building ? "Learn with Otto" : "Ask Otto"}</h2>
            <p>{building ? "Otto combines related pages into one lesson and creates separate lessons for different subjects."
              : multiple ? "Otto will review page " + (selected + 1) + " only. Choose Build a lesson to use all your pages."
              : "Find the first step to revisit and get a hint for what to try next."}</p>
            {title && <small>{title}</small>}
          </div>
        </div>
        <label className="wr-question">
          <span>{correcting && building ? "What should Otto correct?" : building ? "What should Otto focus on?" : "Problem or question"} <small>Optional</small></span>
          <textarea ref={note} value={question} rows={3} maxLength={1200} disabled={sending} autoComplete="off" spellCheck={false}
            placeholder={correcting && building ? "For example, the second line says 2x." : building ? "For example, help me with the questions I missed on fractions."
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
          <span>This is my own work. I agree to share {shared}{skillId ? ", the topic," : ""} and any text I add with Otto’s AI service for {building ? "practice" : "feedback"}.</span>
        </label>
        {error && <p role="alert" className="wr-error">{error}</p>}
        <button type="button" disabled={!ready} className="oc-button oc-button--primary" onClick={send}>
          <span aria-live="polite">{sending ? (building ? "Building your lesson…" : "Reviewing your work…")
            : preparing ? "Preparing photos…" : editing ? "Finish cropping first" : building ? "Send and build lesson" : "Send for review"}</span>
          {!sending && <ArrowRight aria-hidden size={18} />}
        </button>
        {correcting && courses && <button type="button" disabled={sending || preparing || editing} className="oc-inline-link"
          onClick={() => {
            setCorrecting(false);
            setMode("lesson");
            setQuestion(courses.question);
            changePages(courses.pages, 0);
            workspace.current?.scrollIntoView({ block: "start" });
          }}>
          Return to lessons without sending
        </button>}
      </section>
    </div>}
  </div>;
}
