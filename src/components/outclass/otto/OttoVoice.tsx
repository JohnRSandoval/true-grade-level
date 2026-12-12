"use client";

import { AudioLines, LoaderCircle, Mic, Play, Square, Volume2, X } from "lucide-react";
import React, { useEffect, useId, useRef, useState } from "react";
import { clipSeconds, readVoice, recordVoice, transcribeVoice, VoiceError } from "./voice-client";
import styles from "./OttoVoice.module.css";

type VoiceOptions = { brandedHost: boolean; onTranscript: (text: string) => void };
type MicStage = "idle" | "consent" | "permission" | "recording" | "recorded" | "transcribing";
type Speech = { index: number; phase: "loading" | "playing" | "ready" };

function RecordingClock() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      setSeconds(Math.min(clipSeconds, Math.floor((Date.now() - started) / 1000)));
    }, 500);
    return () => window.clearInterval(timer);
  }, []);
  return <span role="timer" aria-label="Recording time" className={styles.time}>
    {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
  </span>;
}

export function useOttoVoice({ brandedHost, onTranscript }: VoiceOptions) {
  const [mic, setMic] = useState<MicStage>("idle");
  const [speech, setSpeech] = useState<Speech | null>(null);
  const [error, setError] = useState("");
  const pending = useRef<AbortController | null>(null);
  const held = useRef<Blob | null>(null);
  const action = useRef<(() => void) | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const latest = useRef(onTranscript);
  useEffect(() => { latest.current = onTranscript; }, [onTranscript]);
  useEffect(() => () => {
    pending.current?.abort();
    held.current = null;
    action.current = null;
  }, []);
  useEffect(() => {
    if (mic === "idle") return;
    panel.current?.scrollIntoView({ block: "nearest" });
    panel.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [mic]);

  function clear() {
    pending.current?.abort();
    pending.current = null;
    action.current = null;
    held.current = null;
    setMic("idle");
    setSpeech(null);
    setError("");
  }

  function close() {
    clear();
    trigger.current?.focus({ preventScroll: true });
  }

  function failed(error: unknown, signal: AbortSignal) {
    if (signal.aborted) return;
    clear();
    setError(error instanceof VoiceError ? error.message : "Couldn’t connect to Otto’s voice. Try again or type your question.");
  }

  async function transcribe(clip: Blob, signal: AbortSignal) {
    held.current = null;
    setMic("transcribing");
    try {
      const transcript = await transcribeVoice(brandedHost, clip, signal);
      if (signal.aborted) return;
      clear();
      latest.current(transcript);
    } catch (error) {
      failed(error, signal);
    }
  }

  async function record() {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    setMic("permission");
    try {
      const { clip, requested } = await recordVoice(signal, finish => {
        action.current = finish;
        setMic("recording");
      });
      if (signal.aborted) return;
      action.current = null;
      if (requested) await transcribe(clip, signal);
      else {
        // A hidden tab, lost microphone, or recording limit is never consent to upload.
        held.current = clip;
        setMic("recorded");
      }
    } catch (error) {
      failed(error, signal);
    }
  }

  async function speak(index: number, text: string) {
    if (speech?.index === index && speech.phase === "ready") {
      action.current?.();
      action.current = null;
      return;
    }
    clear();
    if (speech?.index === index) return;
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    setSpeech({ index, phase: "loading" });
    try {
      await readVoice(brandedHost, text, signal, next => {
        if (signal.aborted) return;
        action.current = typeof next === "function" ? next : null;
        setSpeech({ index, phase: next === "playing" ? "playing" : "ready" });
      });
      if (!signal.aborted) clear();
    } catch (error) {
      failed(error, signal);
    }
  }

  const showPanel = mic !== "idle";
  const listening = mic === "recording";
  const waiting = mic === "permission" || mic === "transcribing";
  const label = listening ? "Stop and transcribe" : showPanel ? "Cancel voice input" : "Dictate a question";
  const recordButton = <button type="button" className={styles.mic} ref={trigger} data-recording={listening}
    aria-label={label} title={label} aria-expanded={showPanel} aria-controls={showPanel ? panelId : undefined}
    onClick={() => {
      if (listening) action.current?.();
      else if (showPanel) close();
      else { clear(); setMic("consent"); }
    }}>
    {listening ? <Square size={16} fill="currentColor" aria-hidden /> : showPanel ? <X size={19} aria-hidden /> : <Mic size={19} aria-hidden />}
  </button>;

  const recordingPanel = error ? <div className={styles.error} role="alert">
    <span>{error}</span><button type="button" onClick={close} aria-label="Dismiss voice error"><X size={16} /></button>
  </div> : !showPanel ? null : <div className={styles.panel} id={panelId} ref={panel} role="group" aria-label="Voice input">
    {mic === "consent" && <>
      <strong><Mic size={17} aria-hidden />Dictate a question</strong>
      <div id={panelId + "-notice"}>
        Record only yourself. Leave out personal details. We’ll share up to {clipSeconds} seconds of audio
        with our AI provider for transcription. Review your draft before sending.
      </div>
    </>}
    <div className={styles.row}>
      {waiting && <span role="status"><LoaderCircle size={17} className={styles.spinner} aria-hidden />
        {mic === "permission" ? "Waiting for microphone…" : "Transcribing…"}
      </span>}
      {listening && <span className={styles.live}><AudioLines size={17} aria-hidden /><span role="status">Recording</span> <RecordingClock /></span>}
      {mic === "recorded" && <span role="status">Recording stopped</span>}
      {mic === "consent" && <button type="button" className={styles.primary} aria-describedby={panelId + "-notice"}
        onClick={() => void record()}><Mic size={16} aria-hidden />Agree and record</button>}
      {listening && <button type="button" className={styles.primary} onClick={() => action.current?.()}>
        <Square size={12} fill="currentColor" aria-hidden />Stop and transcribe
      </button>}
      {mic === "recorded" && <button type="button" className={styles.primary} onClick={() => {
        if (held.current && pending.current) void transcribe(held.current, pending.current.signal);
      }}>Transcribe</button>}
      <button type="button" onClick={close}>Cancel</button>
    </div>
  </div>;

  function speakButton(index: number, text: string) {
    const state = speech?.index === index ? speech.phase : null;
    const Icon = state === "loading" ? LoaderCircle : state === "playing" ? Square : state === "ready" ? Play : Volume2;
    const title = state === "loading" ? "Cancel audio" : state === "playing" ? "Stop" : state === "ready" ? "Play" : "Listen";
    return <button type="button" className={styles.speak} disabled={showPanel} data-active={!!state}
      title={state ? title : "Read this reply aloud with an AI-generated voice"}
      onClick={() => void speak(index, text)}>
      <Icon size={16} className={state === "loading" ? styles.spinner : undefined} aria-hidden />
      {title} · AI voice
    </button>;
  }

  return {
    recordButton, recordingPanel, speakButton,
    active: showPanel,
    speaking: speech?.phase === "playing",
  };
}
