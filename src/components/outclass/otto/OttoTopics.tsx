"use client";

import React, { useId } from "react";
import { ArrowRight, BookOpen, ChartNoAxesColumn, ChartPie, ChartSpline, Check, Dice5, FlaskConical, Gamepad2,
  Route, Scale, Shuffle, Sprout } from "lucide-react";
import { labForSkill, labs } from "@/lib/outclass/labs/catalog";
import { subjectLabels } from "@/lib/outclass/subjects";
import type { TopicAction, TopicChoice, TopicDeck } from "@/lib/outclass/topic-chat";
import css from "./OttoTopics.module.css";

const actions = [
  { kind: "game", label: "Game", Icon: Gamepad2 },
  { kind: "lab", label: "Lab", Icon: FlaskConical },
  { kind: "graph", label: "Graph", Icon: ChartSpline },
  { kind: "lesson", label: "Lesson", Icon: BookOpen },
  { kind: "plan", label: "Plan", Icon: Route },
] as const;

type Props = {
  deck: TopicDeck;
  selected?: string;
  disabled: boolean;
  onChoose: (choice: TopicChoice) => void;
  onStart: (choice: TopicChoice, kind: TopicAction) => void;
  onMore: (allSubjects: boolean) => void;
};

export function OttoTopics({ deck, selected, disabled, onChoose, onStart, onMore }: Props) {
  const name = useId();
  const current = deck.choices.find(choice => choice.slug === selected) ?? deck.choices[0];
  return <section aria-label="Choose a topic" className={css.deck}>
    {deck.choices.map(choice => {
      const active = current === choice;
      return <div className={css.card} key={choice.slug} data-active={active}>
        <label className={css.pick}>
          <input type="radio" name={name} checked={active} disabled={disabled} onChange={() => onChoose(choice)} />
          <span className={"oc-subject-art " + css.art} data-subject={choice.subject} aria-hidden />
          <span className={css.title}><small>{subjectLabels[choice.subject]}</small>{choice.title}</span>
          <span aria-hidden className={css.mark}>{active && <Check size={14} strokeWidth={3} />}</span>
        </label>
        {active && <>
          <p>{choice.reason}</p>
          <div role="group" aria-label={"Try " + choice.title} className={css.actions}>
            {choice.game && <button type="button" data-kind="game" className={css.play} disabled={disabled}
              onClick={() => onStart(choice, "game")}>
              <Gamepad2 size={24} aria-hidden />
              <span><small>Play game · {choice.game.rounds} rounds</small>{choice.game.title}</span>
              <ArrowRight size={18} aria-hidden />
            </button>}
            {actions.filter(a => (a.kind !== "graph" || choice.graph) && (a.kind !== "game" || !choice.game)
              && (a.kind !== "lab" || (choice.subject === "math" && labForSkill(choice.slug))))
              .map(({ kind, label, Icon }) =>
                <button type="button" key={kind} data-kind={kind} disabled={disabled}
                  onClick={() => onStart(choice, kind)}>
                  <Icon size={18} aria-hidden />{label}
                </button>)}
          </div>
        </>}
      </div>;
    })}
    {(deck.more || deck.subject) && <button className={css.more} type="button" disabled={disabled} onClick={() => onMore(!deck.more)}>
      <Shuffle size={16} aria-hidden />{deck.more ? "Show more topics" : "Explore all subjects"}
    </button>}
  </section>;
}

const labIcons = { fractions: ChartPie, slope: ChartSpline, data: ChartNoAxesColumn, probability: Dice5, equations: Scale, area: Sprout };

export function OttoLabMenu({ choices, onStart, disabled }: Pick<Props, "disabled" | "onStart"> & { choices: TopicChoice[] }) {
  return <section aria-label="Choose a math lab" className={css.deck}>
    <div className={css.labMenu}>
      {choices.map(choice => {
        const key = labForSkill(choice.slug);
        const lab = labs.find(item => item.key === key);
        if (!lab || choice.subject !== "math") return null;
        const Icon = labIcons[lab.key];
        return <button key={lab.key} type="button" disabled={disabled} data-kind="lab" data-model={lab.key}
          onClick={() => onStart(choice, "lab")}>
          <span className={css.labIcon}><Icon size={21} aria-hidden /></span>
          <span><strong>{lab.title}</strong>{lab.question}</span>
          <ArrowRight size={16} aria-hidden />
        </button>;
      })}
    </div>
  </section>;
}
