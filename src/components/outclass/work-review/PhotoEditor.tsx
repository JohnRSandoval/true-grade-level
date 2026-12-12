import React, { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Camera, Check, Crop as CropIcon, ImagePlus, RotateCw, Trash2, Undo2, X } from "lucide-react";
import { maxLessonPhotos } from "@/lib/outclass/work-review/contract";
import { acceptedImages, asPage, cropPhoto, fullFrame, preparePages, rotatePhoto, type Crop, type PhotoPage } from "./photo";

function Notebook() {
  return <svg width="164" height="118" viewBox="0 0 164 118" fill="none" aria-hidden="true">
    <path d="M15 77a57 38 0 1 0 114-8A57 38 0 1 0 15 77" fill="#dce7ff" />
    <g transform="rotate(-9 76 57)">
      <rect x="43" y="15" width="78" height="95" rx="8" fill="#b4c9fc" />
      <rect x="39" y="10" width="78" height="95" rx="8" fill="white" stroke="#91adf6" strokeWidth="2" />
      <path d="M40 33h76M40 50h76M40 67h76M40 84h76M53 11v93" stroke="#dce6ff" />
      <g strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M44 25h-10m10 17h-10m10 17h-10m10 17h-10m10 17h-10" stroke="#3459f5" />
        <path d="M61 24q4-6 6-1t-7 7h7m4-5 5 6m-6 0 7-7m5 4h6m-3-3v6m8-8q6-4 5 1l-3 3q6 0 2 4h-5M64 44h6m4-3q7-4 5 1l-3 2q7 4-2 4m12-5h7m-7 4h7M61 64h38M72 74l7 7m-8 0 9-8m5 2h7m-7 4h7" stroke="#304ea8" />
      </g>
    </g>
    <circle cx="117" cy="78" r="21" fill="#06936e" stroke="white" strokeWidth="4" />
    <path d="m109 78 5 5 11-11" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M126 15v16m-8-8h16M25 79v10m-5-5h10" stroke="#e09827" strokeWidth="3" strokeLinecap="round" />
  </svg>;
}

const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

function CropEditor({ photo, onApply, onCancel }: {
  photo: string;
  onApply: (crop: Crop) => void;
  onCancel: () => void;
}) {
  const [crop, setCrop] = useState(fullFrame);
  const { top, right, bottom, left } = crop;
  return <>
    <div className="wr-stage">
      <div className="wr-frame">
        <img src={photo} alt="Photo with adjustable crop boundaries" />
        <span style={{ inset: [top, right, bottom, left].map(value => value + "%").join(" ") }} />
      </div>
    </div>
    <p>Trim the edges to keep only your work.</p>
    <div className="wr-sliders">
      {(["top", "bottom", "left", "right"] as const).map(edge => (
        <label key={edge}>{edge} <span>{crop[edge]}%</span>
          <input type="range" min={0} max={90 - crop[opposite[edge]]} value={crop[edge]}
            aria-label={"Trim " + edge} aria-valuetext={crop[edge] + "%"}
            onChange={event => setCrop({ ...crop, [edge]: event.target.valueAsNumber })} />
        </label>
      ))}
    </div>
    <div className="wr-tools">
      <button type="button" onClick={() => onApply(crop)}><Check size={17} /> Apply crop</button>
      <button type="button" onClick={onCancel}><X size={17} /> Cancel</button>
    </div>
  </>;
}

export function PageStrip({ images, numbers, selected, select }: {
  images: string[];
  numbers?: number[];
  selected: number;
  select: (index: number) => void;
}) {
  if (images.length < 2) return null;
  return <div className="wr-pages" role="group" aria-label="Select a page">
    {images.map((image, index) => {
      const page = numbers?.[index] ?? index + 1;
      return <button key={index} type="button" aria-label={"Page " + page} aria-pressed={selected === index} onClick={() => select(index)}>
        <img src={image} alt="" draggable={false} />
        <span>{page}</span>
      </button>;
    })}
  </div>;
}

type PhotoEditorProps = {
  pages: PhotoPage[];
  selected: number;
  lesson: boolean;
  editing: boolean;
  disabled: boolean;
  onEdit: (editing: boolean) => void;
  onChange: (pages: PhotoPage[], selected: number) => void;
  onPrepare: (preparing: boolean) => void;
};

export function PhotoEditor({ pages, selected, lesson, editing, disabled, onEdit, onChange, onPrepare }: PhotoEditorProps) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const replace = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const page = pages[selected];
  const room = maxLessonPhotos - pages.length;

  function change(next: PhotoPage[], index: number) {
    setError("");
    onChange(next, index);
  }

  function update(replacement: PhotoPage) {
    change(pages.map((item, index) => index === selected ? replacement : item), selected);
  }

  async function processPhotos(operation: () => Promise<void>) {
    if (disabled) return;
    onPrepare(true);
    setError("");
    try {
      await operation();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Choose another photo and try again.");
    } finally {
      onPrepare(false);
    }
  }

  function transform(crop?: Crop) {
    void processPhotos(async () => {
      const image = await (crop ? cropPhoto(page.image, crop) : rotatePhoto(page.image));
      update({ ...page, image });
    });
  }

  function select(files: FileList | null, replacing = false) {
    if (disabled || editing || !files?.length) return;
    const batch = Array.from(files);
    void processPhotos(async () => {
      if (replacing && batch.length !== 1) throw new Error("Choose one replacement for this page.");
      if (!replacing && batch.length > room) {
        throw new Error("You can add up to " + maxLessonPhotos + " pages. Choose fewer photos or remove a page first.");
      }
      const incoming = (await preparePages(batch)).map(asPage);
      if (replacing) update(incoming[0]);
      else change([...pages, ...incoming], pages.length);
    });
  }

  function pick(event: ChangeEvent<HTMLInputElement>) {
    select(event.target.files, event.target === replace.current);
    event.target.value = "";
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    select(event.dataTransfer.files);
  }

  return <fieldset className="wr-editor" disabled={disabled} data-dragging={dragging}
    onDragOver={event => {
      event.preventDefault();
      if (!editing && !disabled && event.dataTransfer.types.includes("Files")) setDragging(true);
    }}
    onDragLeave={event => {
      if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
    }}
    onDrop={drop}>
    <legend className="sr-only">Photos of your work</legend>
    <input ref={picker} hidden type="file" multiple accept={acceptedImages} onChange={pick} />
    <input ref={replace} hidden type="file" accept={acceptedImages} onChange={pick} />
    <input ref={camera} hidden type="file" accept="image/*" capture="environment" onChange={pick} />
    {!page ? <div className="wr-empty">
      <Notebook />
      <h2>{dragging ? "Drop your photos here" : lesson ? "Choose pages to study" : "Show your steps"}</h2>
      <p>{lesson ? "Use homework, quizzes or returned tests. Take a clear photo of each page."
        : "Fit one problem in the frame. Keep the page flat and the writing in focus."}</p>
      <div className="wr-pickers">
        <button type="button" className="oc-button oc-button--primary" onClick={() => picker.current?.click()}>
          <ImagePlus size={18} /> Choose photos
        </button>
        <button type="button" className="oc-button oc-button--secondary" onClick={() => camera.current?.click()}>
          <Camera size={18} /> Take photo
        </button>
      </div>
      <small>Or drop up to {maxLessonPhotos} photos here · 20 MB each</small>
    </div> : editing ? <CropEditor photo={page.image} onApply={transform}
      onCancel={() => { setError(""); onEdit(false); }} /> : <>
      <div className="wr-page-head">
        <strong aria-live="polite">Page {selected + 1} of {pages.length}</strong>
        <div className="wr-tools">
          {room > 0 && <>
            <button type="button" onClick={() => picker.current?.click()}><ImagePlus size={17} /> Add photos</button>
            <button type="button" onClick={() => camera.current?.click()}><Camera size={17} /> Camera</button>
          </>}
          {!room && <small>All {maxLessonPhotos} pages added</small>}
        </div>
      </div>
      <PageStrip images={pages.map(p => p.image)} selected={selected} select={index => change(pages, index)} />
      <div className="wr-stage"><img src={page.image} draggable={false} alt={"Preview of page " + (selected + 1)} /></div>
      <div className="wr-tools" role="group" aria-label={"Edit page " + (selected + 1)}>
        <button type="button" onClick={() => onEdit(true)}><CropIcon size={17} /> Crop</button>
        <button type="button" onClick={() => transform()}><RotateCw size={17} /> Rotate</button>
        {page.original !== page.image && <button type="button" onClick={() => update(asPage(page.original))}>
          <Undo2 size={17} /> Reset
        </button>}
        <button type="button" onClick={() => replace.current?.click()}><ImagePlus size={17} /> Replace</button>
        <button type="button" onClick={() => change(pages.filter((_, index) => index !== selected),
          Math.max(0, Math.min(selected, pages.length - 2)))}>
          <Trash2 size={17} /> Remove
        </button>
      </div>
      <small>Edits stay on this device until you send your work.</small>
    </>}
    {error && <p role="alert" className="wr-error">{error}</p>}
  </fieldset>;
}
