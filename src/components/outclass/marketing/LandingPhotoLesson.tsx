"use client";

import { track } from "@/lib/outclass/analytics";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { ArrowLeft, ArrowRight, Camera, Check, Images, LockKeyhole, Maximize2, Play, Plus, Trash2, X } from "lucide-react";
import { acceptedImages, preparePhoto } from "../work-review/photo";
import styles from "./LandingPhotoLesson.module.css";

const limit = 5;
type Page = { id: number; src: string };

function PaperArt() {
  return <svg className={styles.art} viewBox="0 0 240 149" aria-hidden="true">
    <ellipse cx="119" cy="132" rx="80" ry="8" fill="#bdd2ff" opacity=".55" />
    <g transform="rotate(13 139 80)">
      <rect x="96" y="14" width="91" height="112" fill="#749cff" stroke="#416ce4" strokeWidth="2" rx="9" />
      <rect x="104" y="20" width="76" height="96" fill="#e6f1ff" rx="4" />
      <path d="M115 40h54m-54 12h38m-38 12h54m-54 12h42m-42 12h54" stroke="#abcaff" strokeWidth="4" strokeLinecap="round" />
    </g>
    <g transform="rotate(-10 93 77)">
      <rect x="55" y="18" width="98" height="115" rx="9" fill="#2e56ca" opacity=".17" />
      <rect x="51" y="14" width="98" height="115" rx="9" fill="white" stroke="#7c9eef" strokeWidth="2" />
      <path d="M62 43h76M62 57h76M62 71h76M62 85h76M62 99h76M62 113h76" stroke="#dfebff" strokeWidth="1.7" />
      <path d="M75 24v94" stroke="#fed2c6" strokeWidth="1.8" />
      <path d="M84 37h40" stroke="#3157e8" strokeWidth="5" strokeLinecap="round" />
      <path d="M88 89l19-34 22 34z" fill="#ccf6ea" stroke="#039776" strokeWidth="3" strokeLinejoin="round" />
      <path d="M107 56V89h7v-7h-7" stroke="#039776" strokeDasharray="3 3" strokeWidth="2" fill="none" />
      <path d="M84 106h16m5 0h24" stroke="#9fb9f6" strokeWidth="4" strokeLinecap="round" />
      {[37, 63, 89, 115].map(y => <path key={y} d={`M45 ${y}h15`} stroke="#415fa3" strokeWidth="5" strokeLinecap="round" />)}
    </g>
    <g transform="translate(161 99) rotate(11)">
      <rect x="-25" y="-15" width="58" height="42" rx="11" fill="#2544bd" />
      <path d="M-16-16H-9L-4-23H12L17-16H24Q33-16 33-6V12Q33 23 23 23H-16Q-25 23-25 13V-7Q-25-16-16-16" fill="#3863f6" />
      <circle cx="4" cy="3" r="13" fill="#fff" /><circle cx="4" cy="3" r="8" fill="#193884" />
      <circle cx="1" cy="0" r="3" fill="#8edbff" /><circle cx="24" cy="-7" r="3" fill="#ffce45" />
    </g>
    <path d="M28 30q0-12 12-12-12 0-12-12 0 12-12 12 12 0 12 12M212 80q0-17 17-17-17 0-17-17 0 17-17 17 17 0 17 17" fill="#ffbe25" stroke="#ffbe25" strokeWidth="3" />
  </svg>;
}

export function LandingPhotoLesson({ signup = true }: { signup?: boolean }) {
  const library = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const preview = useRef<HTMLDialogElement>(null);
  const nextId = useRef(0);
  const [pages, setPages] = useState<Page[]>([]);
  const [current, setCurrent] = useState(0);
  const [busy, setBusy] = useState<"prepare" | "save" | null>(null);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [dragging, setDragging] = useState<number | null>(null);
  const page = pages[current];
  const full = pages.length === limit;

  async function add(files: File[]) {
    if (busy || !files.length) return;
    setBusy("prepare");
    setError("");
    const added: Page[] = [];
    const messages = new Set<string>();
    // Work one page at a time to limit peak memory on phone cameras.
    for (const file of files.slice(0, limit - pages.length)) {
      try {
        const src = await preparePhoto(file);
        added.push({ id: nextId.current++, src });
      } catch (cause) {
        messages.add(cause instanceof Error && !(cause instanceof DOMException)
          ? cause.message : "Couldn’t prepare that photo. Try another image.");
      }
    }
    if (files.length > limit - pages.length) messages.add("A lesson can use up to five photos. Extra files were skipped.");
    if (added.length) {
      track("photo_added", { page_count: pages.length + added.length });
      setCurrent(pages.length);
      setPages([...pages, ...added]);
    }
    if (messages.size) track("photo_error", { method: "prepare" });
    setError([...messages].join(" "));
    setBusy(null);
  }

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    void add(files);
  }

  function drop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setOver(false);
    void add(Array.from(event.dataTransfer.files));
  }

  function move(from: number, to: number) {
    if (busy || from === to || to < 0 || to >= pages.length) return;
    const next = pages.slice();
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setCurrent(to);
    setPages(next);
    setError("");
  }

  function remove() {
    track("photo_removed", { page_count: pages.length - 1 });
    setPages(pages.filter(p => p.id !== page.id));
    setCurrent(Math.max(0, Math.min(current, pages.length - 2)));
    setError("");
  }

  async function build() {
    if (busy || !pages.length) return;
    setBusy("save");
    setError("");
    try {
      const { savePhotoDraft } = await import("@/lib/outclass/work-review/draft");
      const destination = await savePhotoDraft(pages.map(p => p.src));
      track("photo_handoff", { page_count: pages.length });
      window.location.assign(destination);
    } catch {
      track("photo_error", { method: "save" });
      setError("This browser couldn’t save your photos for sign-up. Allow cookies and site storage or try a regular browser window. Your photos are still here.");
      setBusy(null);
    }
  }

  return <section className={`oc-width oc-landing-block oc-landing-split ${styles.section}`}
    id="photo-lesson" aria-labelledby="oc-photo-heading">
    <header>
      <p className="oc-site-label">Study from a photo</p>
      <h2 id="oc-photo-heading">Turn your notes into <em>a lesson.</em></h2>
      <p className={styles.copy}>Add up to five photos of homework, notes or a returned test. Otto groups pages by subject and builds a lesson for each one, with fresh questions to try.</p>
      <p className={styles.eligibility}>For independent learners in high school and beyond. {!signup && "During early access, you’ll need an existing account to build your own lesson."}</p>
      <a href="#try-a-lesson" className={styles.sample}><Play size={15} fill="currentColor" aria-hidden /> Try a sample lesson</a>
    </header>

    <div className={styles.panel} data-over={over}
      onDragOver={e => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = busy || full ? "none" : "copy";
        setOver(!busy && !full);
      }}
      onDragLeave={e => { if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setOver(false); }}
      onDrop={drop}>
      <input ref={library} type="file" accept={acceptedImages} multiple hidden aria-label="Choose up to five photos" onChange={choose} />
      <input ref={camera} type="file" accept={acceptedImages} capture="environment" hidden aria-label="Use camera" onChange={choose} />

      {!page ? <div className={styles.empty}>
        <PaperArt />
        <h3>{over ? "Drop your photos here" : "Start with your first page"}</h3>
        <p>Keep names, faces and personal details out of the frame.</p>
      </div> : <>
        <div className={styles.top}>
          <b role="status">Page {current + 1} of {pages.length}</b>
          <button type="button" className={styles.remove} disabled={!!busy} onClick={remove}
            aria-label={`Remove page ${current + 1}`}><Trash2 size={16} /> Remove</button>
        </div>
        <button type="button" className={styles.preview} aria-label={`Enlarge page ${current + 1}`}
          onClick={() => preview.current?.showModal()}>
          <img alt="" src={page.src} draggable={false} />
          <span><Maximize2 size={16} /></span>
        </button>
        <dialog ref={preview} className={styles.dialog} aria-label="Photo preview">
          <button type="button" aria-label="Close photo preview" onClick={() => preview.current?.close()}><X size={22} /></button>
          <img src={page.src} alt={`Selected page ${current + 1}`} draggable={false} />
        </dialog>

        {pages.length > 1 && <div className={styles.strip} role="group" aria-label="Select a page">
          {pages.map((item, i) => <button key={item.id} type="button" disabled={!!busy}
            aria-label={`Select page ${i + 1}`} aria-pressed={current === i} onClick={() => setCurrent(i)}
            draggable={!busy} onDragStart={e => {
              e.dataTransfer.setData("text/plain", String(i + 1));
              e.dataTransfer.effectAllowed = "move";
              setDragging(i);
            }} onDragEnd={() => setDragging(null)}
            onDragOver={e => { if (dragging !== null) e.preventDefault(); }}
            onDrop={e => {
              if (dragging === null) return;
              e.preventDefault();
              e.stopPropagation();
              move(dragging, i);
              setDragging(null);
            }}>
            <img src={item.src} alt="" draggable={false} />
            <span>{current === i && <Check size={13} aria-hidden />}{i + 1}</span>
          </button>)}
        </div>}
        {pages.length > 1 && <div className={styles.order}>
          <button type="button" disabled={!!busy || current === 0} onClick={() => move(current, current - 1)}>
            <ArrowLeft size={16} /> Move earlier
          </button>
          <button type="button" disabled={!!busy || current === pages.length - 1} onClick={() => move(current, current + 1)}>
            Move later <ArrowRight size={16} />
          </button>
        </div>}
      </>}

      {!full && <div className={styles.add}>
        <button type="button" className={page ? styles.addMore : "oc-button oc-button--primary"}
          onClick={() => library.current?.click()} disabled={!!busy}>
          {page ? <Plus size={17} /> : <Images size={19} />} {page ? "Add photos" : "Choose photos"}
        </button>
        <button type="button" className={`${styles.camera} ${page ? styles.addMore : "oc-button oc-button--secondary"}`}
          onClick={() => camera.current?.click()} disabled={!!busy}>
          <Camera size={18} /> Take a photo
        </button>
        {!page && <span>or drop them here</span>}
      </div>}
      <div role="status">{busy === "prepare" && <p className={styles.status}>Preparing photos on this device…</p>}</div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {page && <button type="button" className={`oc-button oc-button--primary ${styles.build}`}
        onClick={build} disabled={!!busy}>{busy === "save" ? "Saving on this device…" : "Build my lesson"} <ArrowRight size={18} /></button>}
      <p className={styles.privacy}><LockKeyhole size={15} aria-hidden />
        {page ? "When you continue, this browser keeps your photos for up to one hour while you access your account. You confirm before sharing them for AI processing."
          : "Photos stay on this device until you confirm sharing."}
      </p>
    </div>
  </section>;
}
