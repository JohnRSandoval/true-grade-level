import React, { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Eye } from "lucide-react";
import type { RecallOutcome } from "@/lib/outclass/work-review/coaching";
import type { PhotoLesson } from "@/lib/outclass/work-review/lesson-contract";
import { OttoMarkdown } from "../otto/OttoMarkdown";
import { OttoMascot } from "../otto/OttoMascot";
import { PhotoChoices } from "./PhotoChoices";

export type RecallCard = { part: PhotoLesson["parts"][number]; source: number };

type Props = {
  card: RecallCard;
  position: number;
  count: number;
  record: (outcome: RecallOutcome) => void;
  next: () => void;
  exit: () => void;
};

// Remount for each card. The optional scratch work stays only in the textarea,
// outside the lesson answers, coaching context and all network requests.
export function PhotoRecall({ card, position, count, record, next, exit }: Props) {
  const { part, source } = card;
  const [showChoices, reveal] = useState(false);
  const [usedExample, showExample] = useState(false);
  const [choice, select] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<RecallOutcome>();
  const prompt = useId();
  const note = useId();
  const example = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const firstInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (usedExample) {
      example.current?.focus({ preventScroll: true });
      example.current?.scrollIntoView({ block: "nearest" });
    }
  }, [usedExample]);

  useEffect(() => {
    if (outcome) {
      feedback.current?.focus({ preventScroll: true });
      feedback.current?.scrollIntoView({ block: "nearest" });
    } else if (showChoices) firstInput.current?.focus();
  }, [showChoices, outcome]);

  function check() {
    if (choice === null || outcome) return;
    const result = choice !== part.correctIndex ? "missed" : usedExample ? "guided" : "independent";
    setOutcome(result);
    record(result);
  }

  return <>
    <div className="wr-coursebar">
      <button type="button" className="oc-inline-link" onClick={exit}><ArrowLeft size={16} /> Back to recap</button>
      <span>Recall {position + 1} of {count}</span>
      <progress className="oc-progress" aria-label="Recall position" value={position + 1} max={count} />
    </div>
    <div className="wr-workspace wr-recall">
      <article className="wr-explain">
        <small>Part {source + 1}</small>
        <h2>{part.title}</h2>
        <div id={prompt}><OttoMarkdown text={part.prompt} /></div>
        {!usedExample && !outcome && <button type="button" className="oc-inline-link wr-recall-help" onClick={() => showExample(true)}>
          <BookOpen size={17} /> Show worked example
        </button>}
        {usedExample && <div className="wr-example" ref={example} tabIndex={-1} role="region" aria-label="Worked example">
          <h3><BookOpen size={18} /> Worked example</h3>
          <OttoMarkdown text={part.example} />
        </div>}
      </article>
      <section className="wr-question-card">
        <h3>{showChoices ? "Which answer matches?" : "Try from memory"}</h3>
        {!showChoices && <p>Work it out before you look at the answers.</p>}
        <label className="wr-question wr-recall-notes">
          <span>Your steps (optional)</span>
          <textarea autoComplete="off" spellCheck={false} rows={3} maxLength={600} readOnly={!!outcome} aria-describedby={note} />
          <small id={note}>Only your choice is checked. Notes stay on this device and clear on the next card or recap.</small>
        </label>
        {showChoices && <PhotoChoices part={part} promptId={prompt} choice={choice} select={select} firstInput={firstInput}
          answer={outcome && choice !== null ? { first: choice, final: choice } : undefined} />}
        {outcome && <div className="wr-response" role="status" tabIndex={-1} ref={feedback} data-right={outcome !== "missed"}>
          <OttoMascot mood={outcome === "missed" ? "encouraging" : "cheering"} size={48} />
          <div>
            <strong>{outcome === "missed" ? "Let’s review this one" : outcome === "guided" ? "Correct with the example" : "Correct without the example"}</strong>
            <OttoMarkdown text={part.options[part.correctIndex]} />
            <OttoMarkdown text={part.feedback} />
          </div>
        </div>}
        <div className="wr-actions">
          {!showChoices ? <button type="button" className="oc-button oc-button--primary" onClick={() => reveal(true)}>
            <Eye size={17} /> Show choices
          </button> : outcome ? <button type="button" className="oc-button oc-button--primary" onClick={next}>
            {position + 1 === count ? "See recap" : "Next card"} <ArrowRight size={17} />
          </button> : <button type="button" className="oc-button oc-button--primary" disabled={choice === null} onClick={check}>
            Check choice
          </button>}
        </div>
      </section>
    </div>
  </>;
}
