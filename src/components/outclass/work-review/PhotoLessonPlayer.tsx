import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, CircleCheck, FlaskConical, Lightbulb, Route, X } from "lucide-react";
import { labForSkill, labs } from "@/lib/outclass/labs/catalog";
import { outclassPath } from "@/lib/outclass/routing";
import { skillCheckPath } from "@/lib/outclass/skill-check-contract";
import type { PhotoLesson } from "@/lib/outclass/work-review/lesson-contract";
import { OttoMarkdown } from "../otto/OttoMarkdown";
import { OttoMascot } from "../otto/OttoMascot";
import "./photo-lesson.css";

export type LessonResponse = {
  lesson: PhotoLesson;
  matchedSkill?: { id: string; title: string; slug: string } | null;
};

type Props = LessonResponse & { brandedHost: boolean; photo: string; edit: () => void; restart: () => void };
type Answer = { first: number; final: number | null };
type Part = PhotoLesson["parts"][number];

function Practice({ part, answer, onAnswer, next, last }: {
  part: Part; answer?: Answer; onAnswer: (answer: Answer) => void; next: () => void; last: boolean;
}) {
  const [choice, setChoice] = useState<number | null>(null);
  const finished = answer?.final != null;
  const again = answer?.final === null;
  const selected = answer?.final ?? choice;
  const correct = selected === part.correctIndex;
  const feedback = useRef<HTMLDivElement>(null);

  function check() {
    if (choice == null || finished) return;
    onAnswer({ first: answer?.first ?? choice, final: again || correct ? choice : null });
    setChoice(null);
  }

  useEffect(() => {
    if (answer) feedback.current?.focus({ preventScroll: true });
  }, [answer]);

  return <section className="wr-question-card">
    <h3>Your turn</h3>
    <div id="wr-prompt"><OttoMarkdown text={part.prompt} /></div>
    <fieldset className="wr-options" aria-labelledby="wr-prompt">
      {part.options.map((text, index) => {
        const right = finished && index === part.correctIndex;
        const missed = answer && !right && (index === answer.first || index === answer.final);
        return <label key={index} data-outcome={right ? "right" : missed ? "miss" : undefined}>
          <input type="radio" name="wr-option" checked={selected === index} disabled={finished || !!missed}
            onChange={() => setChoice(index)} />
          <span>{right ? <Check size={17} /> : missed ? <X size={16} /> : "ABCD"[index]}</span>
          <OttoMarkdown text={text} />
        </label>;
      })}
    </fieldset>
    {answer && <div className="wr-response" role="status" ref={feedback} tabIndex={-1} data-right={finished && correct}>
      {again ? <>
        <strong>Give it one more try</strong>
        <p>Compare your choice with the worked example. What changed in this question?</p>
      </> : <>
        <strong>{correct ? "You’ve got it" : "Let’s unpack it"} · Answer {"ABCD"[part.correctIndex]}</strong>
        <OttoMarkdown text={part.feedback} />
      </>}
    </div>}
    <div className="wr-actions">
      {finished ? <button type="button" className="oc-button oc-button--primary" onClick={next}>
        {last ? "See recap" : "Next part"} <ArrowRight size={17} />
      </button> : <>
        <button type="button" className="oc-button oc-button--primary" disabled={choice === null} onClick={check}>
          {again ? "Check again" : "Check answer"}
        </button>
        {again && <button type="button" className="oc-inline-link"
          onClick={() => onAnswer({ first: answer.first, final: answer.first })}>Show explanation</button>}
      </>}
    </div>
  </section>;
}

function NextSteps({ matchedSkill, brandedHost }: Pick<Props, "matchedSkill" | "brandedHost">) {
  const key = matchedSkill && labForSkill(matchedSkill.slug);
  const lab = key && labs.find(item => item.key === key);
  return <div className="wr-next">
    <h3>Keep practicing</h3>
    {matchedSkill && <>
      <p>{matchedSkill.title}</p>
      <a href={skillCheckPath(matchedSkill.id, brandedHost)}><CircleCheck size={18} /> Take a skill check <ArrowRight size={17} /></a>
      {lab && <a href={outclassPath("/labs?lab=" + lab.key + "&skill=" + encodeURIComponent(matchedSkill.slug), brandedHost)}>
        <FlaskConical size={18} /> Open {lab.title} <ArrowRight size={17} />
      </a>}
    </>}
    <a href={outclassPath(matchedSkill ? "/path?goal=" + encodeURIComponent(matchedSkill.id) : "/path", brandedHost)}>
      <Route size={18} /> {matchedSkill ? "Plan a path to this skill" : "Explore your learning path"} <ArrowRight size={17} />
    </a>
  </div>;
}

export default function PhotoLessonPlayer({ lesson, matchedSkill, photo, brandedHost, edit, restart }: Props) {
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const panel = useRef<HTMLElement>(null);
  const { parts } = lesson;
  const part = parts[step];
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "start" });
  }, [step]);

  function practiceAgain() {
    setAnswers([]);
    setStep(0);
  }

  return <section className="wr-lesson oc-card" ref={panel} tabIndex={-1} aria-label={lesson.title}>
    {step < 0 ? <div className="wr-workspace">
      <div className="wr-sent">
        <div className="wr-stage"><img src={photo} alt="The page used for this lesson" /></div>
      </div>
      <div className="wr-panel">
        <div className="wr-intro">
          <OttoMascot mood="encouraging" size={70} />
          <div><small>Preview · {parts.length} parts</small><h2>{lesson.title}</h2></div>
        </div>
        <div><h3>What Otto read</h3><OttoMarkdown text={lesson.reading} /></div>
        <ul className="wr-topics" aria-label="Topics">
          {lesson.topics.map((topic, i) => <li key={i}>{topic}</li>)}
        </ul>
        <p>Compare this with your page. If Otto misread anything, add a correction and send it again.</p>
        <div className="wr-actions">
          <button type="button" className="oc-button oc-button--primary" onClick={() => setStep(0)}>
            {answers.length ? "Return to lesson" : "Start lesson"} <ArrowRight size={17} />
          </button>
          <button type="button" className="oc-inline-link" onClick={edit}>Add a correction</button>
          <button type="button" className="oc-inline-link" onClick={restart}>Use a different page</button>
        </div>
      </div>
    </div> : part ? <>
      <div className="wr-coursebar">
        <button type="button" className="oc-inline-link" onClick={() => setStep(step - 1)}>
          <ArrowLeft size={16} /> {step ? "Previous part" : "Your page"}
        </button>
        <span>Part {step + 1} of {parts.length}</span>
        <progress className="oc-progress" aria-label="Lesson position" value={step + 1} max={parts.length} />
      </div>
      <div className="wr-workspace" key={step}>
        <article className="wr-explain">
          <h2>{part.title}</h2>
          <OttoMarkdown text={part.explanation} />
          <div className="wr-example">
            <h3><BookOpen size={18} /> Worked example</h3>
            <OttoMarkdown text={part.example} />
          </div>
        </article>
        <Practice part={part} answer={answers[step]} last={step === parts.length - 1}
          onAnswer={answer => setAnswers(current => { const copy = current.slice(); copy[step] = answer; return copy; })}
          next={() => setStep(step + 1)} />
      </div>
    </> : <div className="wr-workspace wr-recap">
      <section>
        <div className="wr-intro">
          <OttoMascot mood="celebrating" size={72} />
          <div><small>Lesson complete</small><h2>{lesson.title}</h2></div>
        </div>
        <p>You practiced {parts.length} ideas. Open any part to revisit the explanation.</p>
        {parts.map((item, index) => {
          const first = answers[index].first === item.correctIndex;
          const second = answers[index].final === item.correctIndex;
          return <details key={index}>
            <summary>{second ? <CircleCheck size={19} /> : <Lightbulb size={19} />}
              <span><small>{first ? "First try" : second ? "Got it on the next try" : "Worth revisiting"}</small>{item.title}</span>
              <ChevronDown size={17} />
            </summary>
            <OttoMarkdown text={item.prompt} />
            <OttoMarkdown text={item.options[item.correctIndex]} />
            <OttoMarkdown text={item.feedback} />
          </details>;
        })}
        <div className="wr-actions">
          <button type="button" className="oc-button oc-button--secondary" onClick={practiceAgain}>Practice again</button>
          <button type="button" className="oc-inline-link" onClick={restart}>Study another page</button>
        </div>
      </section>
      <NextSteps matchedSkill={matchedSkill} brandedHost={brandedHost} />
    </div>}
  </section>;
}
