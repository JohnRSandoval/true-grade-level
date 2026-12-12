"use client";

import React, { useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { maxLessonPhotos } from "@/lib/outclass/work-review/contract";
import { acceptedImages, compressPages, preparePages } from "../work-review/photo";

export function PhotoPreview({ image, page }: { image: string; page: number }) {
  const preview = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="oc-chat-enlarge" aria-label={"Preview photo " + (page + 1)}
      onClick={() => preview.current?.showModal()}>
      <img src={image} alt={"Photo " + (page + 1)} />
    </button>
    <dialog ref={preview} className="oc-chat-preview" aria-label={"Photo " + (page + 1)}
      onClose={e => e.stopPropagation()} onCancel={e => e.stopPropagation()}>
      <button type="button" onClick={() => preview.current?.close()} aria-label="Close photo"><X size={21} /></button>
      <img src={image} alt={"Photo " + (page + 1)} />
    </dialog>
  </>;
}

export function useOttoPhotos() {
  const input = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<string[]>([]);
  const [consent, confirm] = useState(false);
  const [error, setError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const loading = useRef(false);

  function replace(next: string[]) {
    setImages(next);
    confirm(false);
    setError("");
  }

  async function add(files: FileList) {
    if (loading.current || !files.length) return;
    const incoming = Array.from(files);
    if (incoming.length + images.length > maxLessonPhotos) {
      setError("Choose up to five photos per question.");
      return;
    }
    loading.current = true;
    setPreparing(true);
    setError("");
    try {
      const pages = await preparePages(incoming);
      replace(await compressPages([...images, ...pages]));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t open your photos. Try a JPEG.");
    } finally {
      setPreparing(false);
      loading.current = false;
    }
  }

  const trigger = <>
    <input ref={input} type="file" accept={acceptedImages} hidden multiple aria-label="Choose photos for Otto"
      onChange={e => { if (e.target.files) void add(e.target.files); e.target.value = ""; }} />
    <button type="button" className="oc-chat-attach" onClick={() => input.current?.click()} aria-label="Attach photos"
      disabled={preparing || images.length >= maxLessonPhotos} title="Attach up to five photos">
      <Camera size={16} aria-hidden /><span>Photo</span>
    </button>
  </>;

  const tray = <>
    {error && <div className="oc-chat-error" role="alert">{error} <button type="button" onClick={() => setError("")}>Dismiss</button></div>}
    {preparing && <p role="status">Preparing photos on this device…</p>}
    {!!images.length && <div className="oc-chat-tray">
      <div className="oc-chat-pages">{images.map((image, i) =>
        <div key={i}>
          <PhotoPreview image={image} page={i} />
          <button type="button" aria-label={"Remove photo " + (i + 1)} disabled={preparing}
            onClick={() => replace(images.filter((_, j) => j !== i))}><X size={16} aria-hidden /></button>
        </div>)}</div>
      <label><input type="checkbox" checked={consent} onChange={e => confirm(e.target.checked)} />
        <span>I’ve removed names and faces. Share {images.length === 1 ? "this photo" : "these " + images.length + " photos"} with the AI provider when I send.</span>
      </label>
    </div>}
  </>;
  return { images, add, trigger, tray, replace, preparing, ready: !preparing && (!images.length || consent) };
}
