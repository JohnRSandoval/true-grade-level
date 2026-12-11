"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { advanceRound, startRound } from "@/lib/outclass/comeback-round";
import type { ComebackCard } from "@/lib/outclass/lessons/comeback";
import { checkNumberAnswer, parseNumberAnswer } from "@/lib/outclass/lessons/numbers";
import { outclassPath } from "@/lib/outclass/routing";
import { skillCheckPath } from "@/lib/outclass/skill-check-contract";
import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { OttoMascot } from "../otto/OttoMascot";
import { WorkpadDrawer } from "../tools/WorkpadDrawer";
import { ProgressBar } from "../ui/ProgressBar";
import { TactileButton, TactileLink } from "../ui/TactileButton";
import { SequenceBoard } from "../widgets/SequenceBoard";
import { StudyFigure } from "./StudyFigure";
import styles from "./ComebackRound.module.css";

export function ComebackRound({ cards, brandedHost }: { cards: ComebackCard[]; brandedHost: boolean }) {
  const [state, setState] = useState(() => startRound(cards.length));
  const [turn] = state.queue;
  const solved = state.history.filter(h => h.correct).length;
  const dashboard = outclassPath("/dashboard", brandedHost);
  const count = state.history.length;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (count) heading.current?.focus(); }, [count]);

  return <>
    <div className="oc-check-header">
      <a className="oc-inline-link" href={dashboard}>Back to dashboard</a>
      {turn && <WorkpadDrawer available questionKey={"round:" + cards[turn.index].id + ":" + count} />}
    </div>
    <section className="oc-check-body">
      <p className="oc-check-kicker">Comeback round · Unscored practice</p>
      <h1 ref={heading} tabIndex={-1}>{turn ? cards[turn.index].title : "Round complete"}</h1>
      {turn ? <>
        <div className="oc-check-progress" aria-live="polite">
          <span>{turn.second ? "Second try" : cards[turn.index].topic} · {solved} of {cards.length} solved</span>
          <ProgressBar label="Round progress" value={100 * count / (count + state.queue.length)} />
        </div>
        <Exercise key={count} card={cards[turn.index]} second={turn.second} brandedHost={brandedHost}
          last={state.queue.length === 1} advance={correct => setState(advanceRound(state, correct))} />
      </> : <>
        <OttoMascot mood={solved ? "celebrating" : "encouraging"} size={76} />
        <p role="status">You solved {solved} of {cards.length}. A skill check saves new evidence to your map.</p>
        <ul className={styles.summary}>{cards.map((card, index) => {
          const win = state.history.find(h => h.index === index && h.correct);
          return <li key={card.id}>
            <div><strong>{card.title}</strong><small>{win ? win.second ? "Solved on the second try" : "Solved on the first try" : "Worth another look"}</small></div>
            <a className="oc-inline-link" href={skillCheckPath(card.id, brandedHost, win ? undefined : -1)}>
              {win ? "Skill check" : "Practice"} <ArrowRight size={16} aria-hidden="true" />
            </a>
          </li>;
        })}</ul>
        <TactileLink href={dashboard}>Back to dashboard</TactileLink>
      </>}
    </section>
  </>;
}

function Exercise({ card, second, last, brandedHost, advance }: {
  card: ComebackCard; second: boolean; last: boolean; brandedHost: boolean; advance: (correct: boolean) => void;
}) {
  const { example: q, order } = card.exercises[Number(second)];
  const [answer, setAnswer] = useState("");
  const [correct, setCorrect] = useState<boolean>();
  const feedback = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (correct !== undefined) feedback.current?.focus(); }, [correct]);
  const number = q && q.unit !== undefined;
  const valid = number ? !!parseNumberAnswer(answer) : !!answer;

  return <>
    <OttoCompanionDrawer brandedHost={brandedHost} skillId={card.id} title={card.title}
      stage={correct === undefined ? "practice" : "result"} correctCount={correct === undefined ? undefined : Number(correct)}
      totalCount={1} material={correct === undefined ? q?.prompt ?? card.title : q?.explanation ?? card.steps.join(". ")} />
    {correct !== undefined ? <div className={styles.feedback}>
      <h2 tabIndex={-1} ref={feedback}>{correct ? second ? "You got it this time!" : "You got it!" : "Let’s work through it"}</h2>
      {q ? <>
        <p>{q.prompt}</p>
        {q.exhibit && <StudyFigure exhibit={q.exhibit} />}
        {!correct && <p>Your answer was <strong>{answer}</strong>.</p>}
        <p><strong>{q.answer}</strong></p>
        <p>{q.explanation}</p>
      </> : <ol>{card.steps.map(step => <li key={step}>{step}</li>)}</ol>}
      {!correct && !second && <p><RotateCcw size={15} aria-hidden="true" /> You’ll try this skill again before the round ends.</p>}
      <TactileButton onClick={() => advance(correct)}>{last && (correct || second) ? "See results" : "Continue"} <ArrowRight size={17} aria-hidden="true" /></TactileButton>
    </div> : !q ? <SequenceBoard title="Rebuild the method" busy={false} order={order}
      pairs={card.steps.map((observation, id) => ({ observation, id, cue: ["Start", "Apply", "Check"][id], value: id + 1 }))}
      onPass={sequence => setCorrect(sequence.every((id, index) => id === index))} /> :
      <form className="oc-check-answers" onSubmit={event => {
        event.preventDefault();
        if (valid) setCorrect(number ? checkNumberAnswer(answer, q.answer) : answer === q.answer);
      }}>
        <fieldset>
          <legend>{q.prompt}</legend>
          {q.exhibit && <StudyFigure exhibit={q.exhibit} />}
          {q.options ? q.options.map((option, index) => <label key={option}>
            <input type="radio" name="choice" checked={answer === option} onChange={() => setAnswer(option)} />
            <span className="oc-answer-key" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
            <span>{option}</span>
          </label>) : <>
            <label className={styles.number}>Your answer
              <input maxLength={32} autoComplete="off" placeholder="e.g. 3/4" value={answer} onChange={e => setAnswer(e.target.value)} />
              {q.unit}
            </label>
            <small>{answer && !valid ? "Use a number or a fraction with a nonzero denominator." : "Integers, decimals and fractions work."}</small>
          </>}
        </fieldset>
        {q.hint && <details className="oc-practice-example"><summary>Show a hint</summary><p>{q.hint}</p></details>}
        <TactileButton type="submit" disabled={!valid}>Check my answer</TactileButton>
      </form>}
  </>;
}
