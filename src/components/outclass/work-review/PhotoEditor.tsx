import React, { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Camera, Check, Crop as CropIcon, ImagePlus, RotateCw, Trash2, Undo2, X } from "lucide-react";
import { acceptedImages, cropPhoto, fullFrame, preparePhoto, rotatePhoto, type Crop } from "./photo";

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

type PhotoEditorProps = {
  photo: string;
  lesson: boolean;
  editing: boolean;
  disabled: boolean;
  onEdit: (editing: boolean) => void;
  onChange: (photo: string) => void;
  onPrepare: (preparing: boolean) => void;
};

export function PhotoEditor({ photo, lesson, editing, disabled, onEdit, onChange, onPrepare }: PhotoEditorProps) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [original, setOriginal] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  async function processPhoto(operation: Promise<string>, isNew = false) {
    onPrepare(true);
    setError("");
    try {
      const image = await operation;
      if (isNew) setOriginal(image);
      onChange(image);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Choose another photo and try again.");
    } finally {
      onPrepare(false);
    }
  }

  function select(files: FileList | null) {
    if (disabled || !files?.length) return;
    if (files.length > 1) return setError("Choose just one photo at a time.");
    void processPhoto(preparePhoto(files[0]), true);
  }

  function pick(event: ChangeEvent<HTMLInputElement>) {
    select(event.target.files);
    event.target.value = "";
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    select(event.dataTransfer.files);
  }

  return <fieldset className="wr-editor" disabled={disabled}>
    <legend className="sr-only">Photo of your work</legend>
    {!photo ? <div className="wr-empty" data-dragging={dragging}
      onDragOver={event => { event.preventDefault(); setDragging(true); }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
      }}
      onDrop={drop}>
      <Notebook />
      <h2>{dragging ? "Drop your photo here" : lesson ? "Choose a page to study" : "Show your steps"}</h2>
      <p>{lesson ? "Use one clear page of homework, a quiz or a returned test. You can study another page separately."
        : "Fit one problem in the frame. Keep the page flat and the writing in focus."}</p>
      <input ref={picker} hidden type="file" accept={acceptedImages} onChange={pick} />
      <input ref={camera} hidden type="file" accept="image/*" capture="environment" onChange={pick} />
      <div className="wr-pickers">
        <button type="button" className="oc-button oc-button--primary" onClick={() => picker.current?.click()}>
          <ImagePlus size={18} /> Choose photo
        </button>
        <button type="button" className="oc-button oc-button--secondary" onClick={() => camera.current?.click()}>
          <Camera size={18} /> Take photo
        </button>
      </div>
      <small>Or drop an image here · Up to 20 MB</small>
    </div> : editing ? <CropEditor photo={photo} onApply={crop => void processPhoto(cropPhoto(photo, crop))}
      onCancel={() => { setError(""); onEdit(false); }} /> : <>
      <div className="wr-stage"><img src={photo} alt="Preview of the photo Otto will review" /></div>
      <small role="status">Edits stay on this device until you send the photo.</small>
      <div className="wr-tools">
        <button type="button" onClick={() => onEdit(true)}><CropIcon size={17} /> Crop</button>
        <button type="button" onClick={() => void processPhoto(rotatePhoto(photo))}><RotateCw size={17} /> Rotate</button>
        {original && original !== photo && <button type="button" onClick={() => { setError(""); onChange(original); }}>
          <Undo2 size={17} /> Reset
        </button>}
        <button type="button" onClick={() => { setOriginal(""); setError(""); onChange(""); }}>
          <Trash2 size={17} /> Remove
        </button>
      </div>
    </>}
    {error && <p role="alert" className="wr-error">{error}</p>}
  </fieldset>;
}
