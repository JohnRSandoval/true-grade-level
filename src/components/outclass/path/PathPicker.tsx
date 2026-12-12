"use client";

import { useEffect, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { weeklyPaces, type WeeklyMinutes } from "@/lib/outclass/path/plan";
import { formatGradeEquivalent } from "@/lib/outclass/grades";

// A learner's week begins on their local calendar, including at midnight
// and across daylight saving changes. The server sends a stable instant.
export function PathDates({ at, week }: { at: number; week?: number }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return null;
  const date = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  const start = new Date(at);
  if (week === undefined) return <span>Started {date.format(start)}</span>;
  start.setDate(start.getDate() + 7 * week);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return <> · {date.format(start)} – {date.format(end)}</>;
}

type Option = { id: string; subject: string; topic: string; title: string; grade: number; mastered: boolean };

export function PathPicker({ choices, goal, pace, endpoint }: {
  choices: Option[]; goal: string; pace: WeeklyMinutes; endpoint: string;
}) {
  const current = choices.find(c => c.id === goal)!;
  const [subject, setSubject] = useState(current.subject);
  const [topic, setTopic] = useState(current.topic);
  const [selected, setSelected] = useState(goal);
  const [minutes, setMinutes] = useState(pace);
  const subjects = [...new Set(choices.map(c => c.subject))];
  const topics = [...new Set(choices.filter(c => c.subject === subject).map(c => c.topic))];
  const skills = choices.filter(c => c.subject === subject && c.topic === topic);

  function chooseGroup(group: string, strand?: string) {
    const pool = choices.filter(c => c.subject === group && (!strand || c.topic === strand));
    const next = pool.find(c => !c.mastered) ?? pool[0];
    setSubject(group);
    setTopic(next.topic);
    setSelected(next.id);
  }

  return <form className="oc-card oc-path-picker" action={endpoint} method="get" id="path-settings">
    <h2><SlidersHorizontal size={18} aria-hidden="true" /> Choose your goal</h2>
    <label>Subject
      <select value={subject} onChange={event => chooseGroup(event.target.value)}>
        {subjects.map(s => <option key={s}>{s}</option>)}
      </select>
    </label>
    <label>Topic
      <select value={topic} onChange={event => chooseGroup(subject, event.target.value)}>
        {topics.map(t => <option key={t}>{t}</option>)}
      </select>
    </label>
    <label>Target skill
      <select name="goal" value={selected} onChange={event => setSelected(event.target.value)}>
        {skills.map(skill => <option key={skill.id} value={skill.id}>
          {skill.title} · {formatGradeEquivalent(skill.grade)}{skill.mastered ? " · Mastered" : ""}
        </option>)}
      </select>
    </label>
    <p className="oc-path-choice">{skills.find(skill => skill.id === selected)?.title}</p>
    <fieldset>
      <legend>Minutes per week</legend>
      <div>{weeklyPaces.map(value => <label key={value}>
        <input type="radio" name="minutes" checked={value === minutes} value={value} onChange={() => setMinutes(value)} />
        <span>{value}</span>
      </label>)}</div>
    </fieldset>
    <button className="oc-button oc-button--secondary" disabled={selected === goal && minutes === pace}>Preview changes</button>
  </form>;
}
