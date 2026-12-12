"use client";

import { ArrowRight, BadgeCheck, Check, Lightbulb, RotateCcw, Target } from "lucide-react";
import { useRef, useState } from "react";
import type { Lab, LabKey } from "@/lib/outclass/labs/catalog";
import { adjust, emptySample, initialValues, missions, model, spin } from "@/lib/outclass/labs/model";
import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { Board } from "./Board";
import css from "./labs.module.css";

const howTo: Record<LabKey, string> = {
  fractions: "Set the number of pieces. Drag across the lower strip to shade them.",
  area: "Drag the garden’s upper right corner. Each plant takes one square meter.",
  slope: "Drag along the y-axis to slide the line. Drag away from it to change the slope.",
  equations: "Slide to change the weight of every purple box at once. The heavier side sinks.",
  probability: "Choose a mix, then spin the wheel. Changing the mix clears the results.",
  data: "Drag the bars to change the scores. The orange line marks the mean.",
};

type Props = {
  lab: Lab;
  brandedHost: boolean;
  check: { href: string; title: string; id: string } | null;
  map: string;
};

export function Experiment({ lab, brandedHost, check, map }: Props) {
  const rounds = missions[lab.key];
  const [index, setIndex] = useState(0);
  const [prediction, predict] = useState<number | null>(null);
  const [values, setValues] = useState(() => initialValues(lab.key));
  const [sample, setSample] = useState(emptySample);
  const [checked, setChecked] = useState(false);
  const header = useRef<HTMLHeadingElement>(null);
  const mission = rounds[index];
  const m = model(mission, values, sample);
  // Keep the order stable as the model changes, but vary it across challenges.
  const shift = (index + lab.key.length) % m.choices.length;
  const options = [...m.choices.slice(shift), ...m.choices.slice(0, shift)];
  const solved = checked && m.hint === null;
  const last = index === rounds.length - 1;
  const progress = index + Number(solved);
  const context = [
    `Math lab — ${lab.title}. ${m.goal} ${howTo[lab.key]}`,
    `Prediction question: ${m.predict} Learner predicted: ${prediction ?? "undecided"}.`,
    m.controls.map(([label], i) => label + " " + values[i]).join(", "), m.readout,
    solved ? m.explanation : checked ? m.hint : null,
  ].filter(Boolean).join(" ");

  function reset(next: number) {
    setIndex(next);
    setValues(initialValues(lab.key));
    setSample(emptySample);
    predict(null);
    setChecked(false);
    header.current?.focus({ preventScroll: true });
    header.current?.scrollIntoView({ block: "start" });
  }

  function update(next: number[]) {
    if (next.every((n, i) => n === values[i])) return;
    setValues(next);
    if (lab.key === "probability") setSample(emptySample);
    setChecked(false);
  }

  return <>
    <div className={css.title}>
      <h1>{lab.title}</h1>
      <OttoCompanionDrawer key={index} brandedHost={brandedHost} title={lab.title}
        skillId={check?.id} stage={solved ? "result" : "practice"} material={context} />
    </div>
    <section className={`oc-card ${css.workbench}`}>
      <div className={css.brief}>
        <div className={css.round}>
          <span className={css.kicker}><Target size={17} /> Challenge {index + 1} of {rounds.length}</span>
          <div className={css.meter} aria-label={`${progress} challenges complete`} role="img">
            {rounds.map((_, i) => <span key={i} data-done={i < progress} />)}
          </div>
        </div>
        <h2 tabIndex={-1} ref={header}>{m.goal}</h2>
        <fieldset disabled={solved}>
          <legend><strong>Predict</strong> · {m.predict}</legend>
          <div className={css.options}>
            {options.map(n => <button key={n} type="button" aria-pressed={prediction === n}
              onClick={() => predict(n)}>
              {prediction === n && <Check size={16} />}{n}
            </button>)}
          </div>
        </fieldset>
      </div>
      <div className={css.experiment}>
        <div className={css.canvas}>
          <Board mission={mission} sample={sample} values={values} label={m.controls.map(([label], i) => label + " " + values[i]).join(", ") + ". " + m.readout}
            update={solved ? undefined : update} />
          <div className={css.live} aria-live="polite">{m.readout}</div>
        </div>
        <p className={css.tip}>{howTo[lab.key]}</p>
        <fieldset disabled={solved} className={css.adjust}>
          <legend className="sr-only">Adjust the model</legend>
          {m.controls.map(([label, min, max], i) => <label className={css.slider} key={label}>
            <span>{label}</span>
            <input type="range" min={min} max={max} step={1} value={values[i]} onChange={event =>
              update(adjust(lab.key, values, i, Number(event.target.value)))} />
            <b aria-hidden>{values[i]}</b>
          </label>)}
          {lab.key === "probability" && <div className={css.options}>
            {[1, 25, 100].map(count => <button type="button" key={count} onClick={() => {
              setSample(spin(sample, values[0], count));
              setChecked(false);
            }}>Spin ×{count}</button>)}
          </div>}
        </fieldset>
      </div>
      <div className={css.result}>
        <div role="status">
          {checked && <div className={css.feedback} data-solved={solved}>
            <strong>{solved ? <><BadgeCheck size={19} />{last ? "Lab complete" : "Model matched"}</>
              : <><Lightbulb size={18} />Try this</>}</strong>
            {solved ? <>
              {prediction !== null && <p>{prediction === m.answer ? "Your prediction held up." : `You predicted ${prediction}. The model shows ${m.answer}.`}</p>}
              <p>{m.explanation}</p>
            </> : <p>{m.hint}</p>}
          </div>}
        </div>
        <div className={css.actions}>
          {solved ? last ? <a className="oc-button oc-button--primary" href={check?.href ?? map}>
            {check ? "Take skill check" : "Open skill map"} <ArrowRight size={17} />
          </a> : <button type="button" className="oc-button oc-button--primary" onClick={() => reset(index + 1)}>
            Next challenge <ArrowRight size={17} />
          </button> : <button type="button" className="oc-button oc-button--primary" onClick={() => setChecked(true)}>
            Check my model <Check size={18} />
          </button>}
          <button className={css.reset} type="button" onClick={() => reset(solved && last ? 0 : index)}>
            <RotateCcw size={16} /> {solved && last ? "Play again" : "Reset"}
          </button>
        </div>
      </div>
    </section>
    {!(last && solved) && <div className={css.after}>
      <div>
        <h2>{check?.title ?? "Keep practicing"}</h2>
        <p>Explore freely here. Take a skill check to update your map.</p>
      </div>
      <a className="oc-button oc-button--secondary" href={check?.href ?? map}>
        {check ? "Take skill check" : "Open skill map"} <ArrowRight size={17} />
      </a>
    </div>}
  </>;
}
