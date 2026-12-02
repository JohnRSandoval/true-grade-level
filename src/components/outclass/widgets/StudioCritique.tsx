"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  STUDIO_MAX_CHARS,
  STUDIO_MIN_CHARS,
  studioCriteria,
  studioFeedbackSchema,
  type StudioCriterion,
  type StudioFeedback,
  type StudioStage,
} from "@/lib/outclass/studio/contracts";
import { TactileButton } from "../ui/TactileButton";
import styles from "./StudioCritique.module.css";

type StudioCritiqueProps = {
  lessonId: string;
  stage: StudioStage;
  prompt: string;
  sample?: string;
  strengthHint?: string;
  rubric?: readonly StudioCriterion[];
  endpoint: string;
  onPassed: (receiptId: string) => void | Promise<void>;
};

type Review = { feedback: StudioFeedback; submittedDraft: string };

export function StudioCritique(props: StudioCritiqueProps) {
  return <StudioTask key={props.lessonId + "/" + props.stage} {...props} />;
}

function StudioTask({ lessonId, stage, prompt, sample, strengthHint, rubric, endpoint, onPassed }: StudioCritiqueProps) {
  const [draft, setDraft] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [continuing, setContinuing] = useState(false);
  const formId = useId();
  const feedbackTitle = useRef<HTMLHeadingElement>(null);
  const currentRequest = useRef<AbortController | null>(null);

  const response = draft.trim();
  const staleReview = Boolean(review && review.submittedDraft !== response);
  const criteria = studioCriteria(rubric);
  const words = response.match(/\S+/g)?.length ?? 0;
  const receipt = !staleReview && review?.feedback.passed ? review.feedback.receiptId : null;

  useEffect(() => () => currentRequest.current?.abort(), []);
  useEffect(() => { if (review) feedbackTitle.current?.focus(); }, [review]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (response.length < STUDIO_MIN_CHARS || currentRequest.current || continuing) return;

    const controller = new AbortController();
    currentRequest.current = controller;
    setPending(true);
    setError("");
    try {
      const result = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lesson_id: lessonId, stage, response }),
        signal: controller.signal,
      });
      const body = await result.json().catch(() => null);
      if (!result.ok) throw new Error(typeof body?.error === "string" ? body.error : "Feedback was unavailable. Try again.");
      const parsed = studioFeedbackSchema.safeParse(body);
      if (!parsed.success || parsed.data.passed !== Boolean(parsed.data.receiptId)) {
        throw new Error("Feedback was unavailable. Try again.");
      }
      setReview({ feedback: parsed.data, submittedDraft: response });
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(error instanceof Error ? error.message : "Feedback was unavailable. Try again.");
      }
    } finally {
      if (!controller.signal.aborted) {
        currentRequest.current = null;
        setPending(false);
      }
    }
  }

  async function advance() {
    if (!receipt || continuing) return;
    setContinuing(true);
    setError("");
    try {
      await onPassed(receipt);
    } catch {
      setError("Your passing response is saved. Try continuing again.");
    } finally {
      setContinuing(false);
    }
  }

  return (
    <section className={styles.studio} aria-labelledby={formId + "-title"}>
      <div>
        <h3 className={styles.title} id={formId + "-title"}>Studio critique</h3>
        <p className={styles.prompt}>{prompt}</p>
      </div>

      {sample && <div className={styles.sample}><p className={styles.sampleLabel}>Source material</p><p>{sample}</p></div>}
      {strengthHint && (
        <details className={styles.hint}>
          <summary>Show strength hint</summary>
          <p>{strengthHint}</p>
        </details>
      )}

      <form className={styles.form} onSubmit={submit} aria-busy={pending}>
        <label className={styles.label} htmlFor={formId + "-response"}>Your response</label>
        <p className={styles.guidance} id={formId + "-guidance"}>Aim for two to four sentences. Include one detail and explain why it matters.</p>
        <textarea
          id={formId + "-response"}
          className={styles.response}
          name="response"
          rows={5}
          maxLength={STUDIO_MAX_CHARS}
          minLength={STUDIO_MIN_CHARS}
          required
          readOnly={pending || continuing}
          value={draft}
          aria-describedby={formId + "-guidance " + formId + "-count"}
          onChange={event => setDraft(event.target.value)}
        />
        <div className={styles.actions}>
          <p className={styles.count} id={formId + "-count"}>
            {words} {words === 1 ? "word" : "words"} <span>{draft.length}/{STUDIO_MAX_CHARS} characters</span>
          </p>
          <TactileButton variant={receipt ? "secondary" : "primary"} type="submit"
            disabled={pending || continuing || response.length < STUDIO_MIN_CHARS || Boolean(receipt)}>
            {pending ? "Checking response…" : review ? "Check revision" : "Get feedback"}
          </TactileButton>
        </div>
      </form>

      {review && (
        <section className={styles.feedback} aria-labelledby={formId + "-feedback"}>
          <header className={styles.feedbackHeader}>
            <h4 id={formId + "-feedback"} ref={feedbackTitle} tabIndex={-1}>
              {staleReview ? "Feedback on your previous draft" : review.feedback.passed ? "Mastery pass" : "Revise your response"}
            </h4>
            {!staleReview && <span className={review.feedback.passed ? styles.pass : styles.revise}>
              {review.feedback.rubricScores.reduce((total, score) => total + score, 0)}/9
            </span>}
          </header>
          {review.feedback.grader === "local" && <p className={styles.guidance}>Practice checklist</p>}
          <dl className={styles.rubric}>
            {criteria.map((criterion, index) => (
              <div key={criterion.criterion}>
                <dt title={criterion.guidance}>{criterion.criterion}</dt>
                <dd>{review.feedback.rubricScores[index]}/3</dd>
              </div>
            ))}
          </dl>
          <div className={styles.notes}>
            <div>
              <p className={styles.noteLabel}>What worked</p>
              <blockquote>“{review.feedback.whatWorked.quote}”</blockquote>
              <p>{review.feedback.whatWorked.note}</p>
            </div>
            <div>
              <p className={styles.noteLabel}>One thing to work on</p>
              <p>{review.feedback.oneFix}</p>
            </div>
          </div>
          {review.feedback.passed && review.feedback.revisedExample && (
            <details className={styles.hint}>
              <summary>View a revised example</summary>
              <p>{review.feedback.revisedExample}</p>
            </details>
          )}
          {receipt && (
            <div className={styles.continue}>
              <TactileButton disabled={continuing || pending} onClick={() => void advance()}>
                {continuing ? "Continuing…" : "Continue lesson"}
              </TactileButton>
            </div>
          )}
        </section>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>
  );
}
