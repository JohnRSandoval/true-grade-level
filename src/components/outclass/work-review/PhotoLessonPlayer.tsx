import React, { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Brain, ChevronDown, CircleCheck, FlaskConical, Lightbulb, Route } from "lucide-react";
import { labForSkill, labs } from "@/lib/outclass/labs/catalog";
import { outclassPath } from "@/lib/outclass/routing";
import { skillCheckPath } from "@/lib/outclass/skill-check-contract";
import type { PhotoLesson } from "@/lib/outclass/work-review/lesson-contract";
import { lessonCoaching, recallTargets, replayParts, type PracticeAnswer as Answer, type RecallResults } from "@/lib/outclass/work-review/coaching";
import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { OttoMarkdown } from "../otto/OttoMarkdown";
import { OttoMascot } from "../otto/OttoMascot";
import { OttoCelebration } from "../otto/OttoCelebration";
import { PageStrip } from "./PhotoEditor";
import { PhotoChoices } from "./PhotoChoices";
import { PhotoRecall, type RecallCard } from "./PhotoRecall";
import "./photo-lesson.css";

export type LessonResponse = {
  lesson: PhotoLesson;
  matchedSkill?: { id: string; title: string; slug: string } | null;
};

type Props = LessonResponse & {
  brandedHost: boolean; images: string[]; pages: number[];
  edit: () => void; restart: () => void; complete: () => void; chooseAnother?: () => void;
};
type Part = PhotoLesson["parts"][number];

function Practice({ part, answer, onAnswer, next, last }: {
  part: Part; answer?: Answer; onAnswer: (answer: Answer) => void; next: () => void; last: boolean;
}) {
  const [choice, setChoice] = useState<number | null>(null);
  const promptId = useId();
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
    if (answer) {
      feedback.current?.focus({ preventScroll: true });
      feedback.current?.scrollIntoView({ block: "nearest" });
    }
  }, [answer]);

  return <section className="wr-question-card">
    <h3>Your turn</h3>
    <div id={promptId}><OttoMarkdown text={part.prompt} /></div>
    <PhotoChoices part={part} promptId={promptId} choice={choice} answer={answer} select={setChoice} />
    {answer && <div className="wr-response" role="status" ref={feedback} tabIndex={-1} data-right={finished && correct}>
      <OttoMascot mood={again ? "curious" : !correct ? "encouraging" : answer.first === selected ? "celebrating" : "cheering"} size={54} />
      <div>
      {again ? <>
        <strong>Give it one more try</strong>
        <p>Compare your choice with the worked example. What changed in this question?</p>
      </> : <>
        <strong>{!correct ? "Let’s unpack it" : answer.first === selected ? "You’ve got it" : "You worked it out"} · Answer {"ABCD"[part.correctIndex]}</strong>
        <OttoMarkdown text={part.feedback} />
      </>}
      </div>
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

function NextSteps({ matchedSkill, brandedHost, coach }: Pick<Props, "matchedSkill" | "brandedHost"> & { coach: React.ReactNode }) {
  const key = matchedSkill && labForSkill(matchedSkill.slug);
  const lab = key && labs.find(item => item.key === key);
  return <div className="wr-next">
    <h3>Keep practicing</h3>
    {coach}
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

export default function PhotoLessonPlayer({ lesson, matchedSkill, images, pages, brandedHost, edit, restart, complete, chooseAnother }: Props) {
  const [preview, setPreview] = useState(0);
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const panel = useRef<HTMLElement>(null);
  const celebrated = useRef(false);
  const [celebration, setCelebration] = useState<"recovery" | "milestone" | null>(null);
  const [parts, setParts] = useState(lesson.parts);
  const [recall, setRecall] = useState<RecallResults>({});
  const [round, setRound] = useState<{ cards: RecallCard[]; position: number } | null>(null);
  const targets = recallTargets(parts, answers, recall);
  const part = parts[step];
  const coach = !round && step >= 0 && <div className="wr-coaching">
    <OttoCompanionDrawer key={step} brandedHost={brandedHost} skillId={matchedSkill?.id}
      {...lessonCoaching({ ...lesson, parts }, step, answers, recall)} />
    <span>{part ? "Get a hint or try another example." : "Try a personalized game or teach it back."} Your photo stays out of chat.</span>
  </div>;
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "start" });
  }, [step, round?.position]);

  function startRecall(indices: number[]) {
    // Freeze this round so each answer updates the next review without
    // reordering the current cards. Always grade the displayed shuffle.
    const shuffled = replayParts(indices.map(index => parts[index]));
    setRound({ cards: shuffled.map((item, i) => ({ part: item, source: indices[i] })), position: 0 });
    setCelebration(null);
  }

  function practiceAgain() {
    setRecall({});
    setParts(replayParts(parts));
    setCelebration(null);
    setAnswers([]);
    setStep(0);
  }

  return <section className="wr-lesson oc-card" ref={panel} tabIndex={-1} aria-label={lesson.title}>
    {celebration && <OttoCelebration kind={celebration}
      title={celebration === "recovery" ? "You turned it around" : "Every part solved"}
      message={celebration === "recovery" ? "You corrected a missed step on your next try." : "You solved each new problem on your first try."} />}
    {step < 0 ? <div className="wr-workspace">
      <div className="wr-sent">
          <PageStrip images={images} numbers={pages} selected={preview} select={setPreview} />
          <div className="wr-stage"><img src={images[preview]} alt={"Page " + pages[preview] + " used for this lesson"} /></div>
          <small>Page {pages[preview]} {images.length > 1 && "· " + images.length + " pages combined"}</small>
      </div>
      <div className="wr-panel">
        <div className="wr-intro">
          <OttoMascot mood="curious" size={70} />
          <div><small>Preview · {parts.length} parts</small><h2>{lesson.title}</h2></div>
        </div>
        <div><h3>What Otto read</h3><OttoMarkdown text={lesson.reading} /></div>
        <ul className="wr-topics" aria-label="Topics">
          {lesson.topics.map((topic, i) => <li key={i}>{topic}</li>)}
        </ul>
        <p>Compare this with your work. If Otto misread anything, add a correction and send it again.</p>
        <div className="wr-actions">
          <button type="button" className="oc-button oc-button--primary" onClick={() => setStep(0)}>
            {answers.length ? "Return to lesson" : "Start lesson"} <ArrowRight size={17} />
          </button>
          <button type="button" className="oc-inline-link" onClick={edit}>Add a correction</button>
          {!chooseAnother && <button type="button" className="oc-inline-link" onClick={restart}>Use different photos</button>}
        </div>
      </div>
    </div> : part ? <>
      <div className="wr-coursebar">
        <button type="button" className="oc-inline-link" onClick={() => setStep(step - 1)}>
          <ArrowLeft size={16} /> {step ? "Previous part" : "Lesson preview"}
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
          {coach}
        </article>
        <Practice part={part} answer={answers[step]} last={step === parts.length - 1}
          onAnswer={answer => setAnswers(current => { const copy = current.slice(); copy[step] = answer; return copy; })}
          next={() => {
            if (step === parts.length - 1) {
              complete();
              if (!celebrated.current) {
                const recovered = parts.some((item, i) => answers[i].first !== item.correctIndex && answers[i].final === item.correctIndex);
                const clean = parts.every((item, i) => answers[i].first === item.correctIndex);
                if (recovered || clean) {
                  setCelebration(recovered ? "recovery" : "milestone");
                  celebrated.current = true;
                }
              }
            }
            setStep(step + 1);
          }} />
      </div>
    </> : round ? <PhotoRecall key={round.position} card={round.cards[round.position]}
      position={round.position} count={round.cards.length} exit={() => setRound(null)}
      record={outcome => setRecall(previous => ({ ...previous, [round.cards[round.position].source]: outcome }))}
      next={() => setRound(round.position + 1 === round.cards.length ? null : { ...round, position: round.position + 1 })} />
    : <div className="wr-workspace wr-recap">
      <section>
        <div className="wr-intro">
          <OttoMascot mood="celebrating" size={72} />
          <div><small>Lesson complete</small><h2>{lesson.title}</h2></div>
        </div>
        <div className="wr-recall-start">
          <h3><Brain size={20} aria-hidden /> Try from memory</h3>
          <p>{targets.length ? "Review the questions that took another try or a little help. Answer before revealing the choices."
            : Object.keys(recall).length ? "You’re caught up. Try the whole set from memory whenever you like."
            : "You got every part on your first try. See if you can answer before you reveal the choices."}</p>
          <div className="wr-actions">
            {targets.length > 0 && <button type="button" className="oc-button oc-button--primary" onClick={() => startRecall(targets)}>
              {targets.length === 1 ? "Review 1 part" : "Review " + targets.length + " parts"} <ArrowRight size={17} />
            </button>}
            {targets.length < parts.length && <button type="button" className={targets.length ? "oc-inline-link" : "oc-button oc-button--primary"}
              onClick={() => startRecall(parts.map((_, i) => i))}>Recall all {parts.length} parts</button>}
          </div>
        </div>
        <p>Open any part to revisit the explanation.</p>
        {parts.map((item, index) => {
          const first = answers[index].first === item.correctIndex;
          const second = answers[index].final === item.correctIndex;
          const latest = recall[index];
          const solved = latest ? latest !== "missed" : second;
          return <details key={index}>
            <summary>{solved ? <CircleCheck size={19} /> : <Lightbulb size={19} />}
              <span>
                <small>{first ? "First try" : second ? "Got it on the next try" : latest ? "Missed in lesson" : "Worth revisiting"}</small>
                {item.title}
                {latest && <small data-recall={latest}>Recall · {latest === "independent" ? "Correct without the example"
                  : latest === "guided" ? "Correct with the example" : "Try again"}</small>}
              </span>
              <ChevronDown size={17} />
            </summary>
            <OttoMarkdown text={item.prompt} />
            <OttoMarkdown text={item.options[item.correctIndex]} />
            <OttoMarkdown text={item.feedback} />
          </details>;
        })}
        <div className="wr-actions">
          <button type="button" className="oc-button oc-button--secondary" onClick={practiceAgain}>Replay full lesson</button>
          <button type="button" className="oc-inline-link" onClick={chooseAnother ?? restart}>
            {chooseAnother ? "Choose another lesson" : "Study another page"}
          </button>
        </div>
      </section>
      <NextSteps coach={coach} matchedSkill={matchedSkill} brandedHost={brandedHost} />
    </div>}
  </section>;
}
