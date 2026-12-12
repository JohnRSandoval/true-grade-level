"use client";

import { ArrowLeft, ChevronRight, Clock3 } from "lucide-react";
import React, { useEffect, useRef, type ReactNode } from "react";
import "./sprint-runner.css";

type Props = {
  id: string;
  subject: string;
  skill?: string;
  prompt: string;
  options: readonly string[];
  sampled: number;
  total: number;
  fixedLength?: boolean;
  seconds: number;
  busy: boolean;
  tools?: ReactNode;
  children?: ReactNode;
  onAnswer: (index: number) => void;
  onBack: () => void;
  onSkip?: () => void;
};

function elapsedTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const mm = minutes >= 60 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}` : minutes;
  return `${mm}:${String(seconds % 60).padStart(2, "0")}`;
}

export function CheckQuestion({
  id, subject, skill, prompt, options, sampled, total, fixedLength, seconds, busy, tools, children,
  onAnswer, onBack, onSkip,
}: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (panel.current && panel.current.getBoundingClientRect().top < 0) panel.current.scrollIntoView();
  }, [id]);

  useEffect(() => {
    function choose(event: KeyboardEvent) {
      if (busy || document.querySelector("dialog[open]") || event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, select, dialog, [contenteditable]")) return;
      if (/^[1-9]$/.test(event.key) && Number(event.key) <= options.length) onAnswer(Number(event.key) - 1);
    }
    window.addEventListener("keydown", choose);
    return () => window.removeEventListener("keydown", choose);
  }, [busy, onAnswer, options.length]);

  const art = /math/i.test(subject) ? "math" : /systems|engineering/i.test(subject) ? "engineering"
    : /science|scientific/i.test(subject) ? "science" : /writing/i.test(subject) ? "writing"
      : /arts/i.test(subject) ? "arts" : "reading";
  return (
    <article className="sprint-questions" aria-busy={busy} ref={panel}>
      {children}
      <div className="sprint-check-top">
        <strong>Question {sampled + 1}{fixedLength && ` of ${total}`}</strong>
        <span className="sprint-clock" role="timer" aria-label="Elapsed time" title="There’s no time limit.">
          <Clock3 size={16} aria-hidden="true" />Elapsed {elapsedTime(seconds)}
        </span>
      </div>
      <progress value={sampled} max={total} aria-label="Check progress" />
      <div className="oc-card sprint-question-panel">
        <div className="sprint-check-top">
          <div className="sprint-subject">
            <span className="oc-subject-art" aria-hidden="true" data-subject={art} />
            <span>{subject}{skill && <small>{skill}</small>}</span>
          </div>
          {tools}
        </div>
        <h1 ref={heading} tabIndex={-1}>{prompt}</h1>
        <div className="sprint-options" role="group" aria-label="Answer choices">
          {options.map((option, index) => (
            <button key={id + index} type="button" disabled={busy} onClick={() => onAnswer(index)}>
              <span aria-hidden="true">{index + 1}</span><span>{option}</span>
            </button>
          ))}
        </div>
        <div className="sprint-actions">
          <button type="button" disabled={busy || !sampled} onClick={onBack}>
            <ArrowLeft size={17} aria-hidden="true" /> Back
          </button>
          <span>Choose an answer or press 1–{options.length}</span>
          {onSkip && <button type="button" disabled={busy} onClick={onSkip}>
            Skip <ChevronRight size={17} aria-hidden="true" />
          </button>}
        </div>
      </div>
    </article>
  );
}
