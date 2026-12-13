"use client";

import { track } from "@/lib/outclass/analytics";

import React, { useState } from "react";
import { ArrowRight, Check, ChevronDown, Route, Target } from "lucide-react";
import type { ChatPlan } from "@/lib/outclass/path/chat-plan";
import { pathActions, weeklyPaces, type SavedPath, type WeeklyMinutes } from "@/lib/outclass/path/plan";
import { useRouter } from "next/navigation";
import { outclassPath, stripOutclassPrefix } from "@/lib/outclass/routing";
import styles from "./OttoPlan.module.css";

const kinds = { practice: "Practice", lesson: "Lesson", check: "Skill check", review: "Review" };

export function OttoPlan({ plan, brandedHost, onChange }: {
  plan: ChatPlan;
  brandedHost: boolean;
  onChange?: (goal: ChatPlan["goal"], minutes: ChatPlan["weeklyMinutes"]) => void;
}) {
  const router = useRouter();
  const choices = [plan.goal, ...plan.alternatives];
  const [selected, select] = useState(plan.goal.id);
  const [minutes, setMinutes] = useState<WeeklyMinutes>(plan.weeklyMinutes);
  const [saved, setSaved] = useState(plan.saved);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const goal = choices.find(item => item.id === selected) ?? plan.goal;
  const current = choices.find(item => item.id === saved?.target_node_id);
  const active = !locked && saved?.target_node_id === goal.id && saved.weekly_minutes === minutes;
  const replacing = Boolean(saved && saved.target_node_id !== goal.id);
  const schedule = goal.pace[minutes];
  const week = goal.steps.slice(0, schedule.count);
  const path = outclassPath("/path", brandedHost);
  const preview = path + "?" + new URLSearchParams({ goal: goal.id, minutes: String(minutes) });

  function changed() {
    setConfirm(false);
    setSuccess(false);
    if (!locked) setError("");
  }

  async function save() {
    if (busy || locked || active || !plan.available) return;
    if (replacing && !confirm) { setConfirm(true); return; }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(path + "/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ learner: plan.learner, goal: goal.id, minutes, expected: saved, replace: replacing && confirm }),
      });
      const data: { saved?: SavedPath; error?: string } = await response.json();
      if (response.ok && data.saved?.target_node_id === goal.id && data.saved.weekly_minutes === minutes) {
        setSaved(data.saved);
        track("otto_plan_saved");
        setConfirm(false);
        setSuccess(true);
        // Refresh recommendations behind the drawer without restarting a lesson.
        if (["/dashboard", "/path"].includes(stripOutclassPrefix(window.location.pathname))) router.refresh();
      } else {
        if ([401, 403, 409].includes(response.status)) { setLocked(true); setConfirm(false); }
        setError(data.error || "Couldn’t save your plan. Check your connection and try again.");
      }
    } catch {
      setError("We couldn’t confirm the save. Check your learning path before trying again.");
    } finally {
      setBusy(false);
    }
  }

  return <section className={styles.card} aria-label="Your study plan" aria-busy={busy}>
    <div className={styles.tag}><Route size={17} aria-hidden /> {active ? "Saved plan" : "Study plan preview"} · {goal.subject}</div>
    <h3>{goal.title}</h3>
    <div className={styles.meter}>
      <progress value={goal.mastered} max={goal.total} aria-label="Skills mastered" />
      <span>{goal.mastered} of {goal.total} mastered</span>
    </div>

    {choices.length > 1 && <label className={styles.goal}>
      <span>Goal</span>
      <select disabled={busy} value={goal.id} onChange={e => {
        const next = choices.find(item => item.id === e.target.value);
        if (next && next.id !== goal.id) {
          select(next.id);
          changed();
          onChange?.(next, minutes);
        }
      }}>
        {choices.map(item => <option key={item.id} value={item.id}>
          {item.subject} · {item.title}
        </option>)}
      </select>
      <ChevronDown size={16} aria-hidden />
    </label>}

    <fieldset className={styles.pace} disabled={busy}>
      <legend>Minutes per week</legend>
      <div>{weeklyPaces.map(value => <button type="button" key={value} aria-pressed={minutes === value}
        aria-label={value + " minutes per week"} onClick={() => {
          if (value !== minutes) {
            setMinutes(value);
            changed();
            onChange?.(goal, value);
          }
        }}>
        {value}
      </button>)}</div>
    </fieldset>

    <div className={styles.schedule}>
      <div className={styles.summary} role="status">
        <Target size={17} aria-hidden />
        {schedule.weeks ? <>About {schedule.weeks} {schedule.weeks === 1 ? "week" : "weeks"} · {schedule.firstWeek} min this week</> : "Goal reached"}
      </div>
      {week.length ? <>
        <ol>{week.map((step, i) => <li key={i}>
          <span>{i + 1}</span>
          <div>
            <b>{step.title}</b>
            <small>{kinds[step.kind]} · {step.minutes} min</small>
            {i === 0 && goal.first && <p>{goal.first.reason}</p>}
          </div>
        </li>)}</ol>
        {schedule.count > week.length && <p>Plus {schedule.count - week.length} more this week.</p>}
      </> : <p>You’ve mastered this set of skills. Pick another goal whenever you’re ready.</p>}
    </div>

    {!plan.available && <p className={styles.note}>Your saved plan is unavailable. You can still preview this one.</p>}
    {confirm && <p className={styles.note} role="status">Replace {current ? `“${current.title}”` : "your current goal"} with “{goal.title}”? Your skill progress stays on your map.</p>}
    {error && <p role="alert" className={styles.warning}>{error}</p>}
    {success && <p className={styles.success} role="status"><Check size={17} /> Saved to your learning path.</p>}
    {active && goal.shortcut && <p className={styles.note}>
      Already know the basics? Try a {goal.shortcut.minutes}-minute check on <strong>{goal.shortcut.title}</strong> to find your starting point.
    </p>}
    <div className={styles.actions}>
      {!active && !locked && plan.available && <button type="button" className={styles.primary} disabled={busy} onClick={save}>
        {busy ? "Saving…" : confirm ? "Confirm replacement" : replacing ? "Replace saved goal" : saved ? "Save pace" : "Save this plan"}
      </button>}
      {confirm && <button type="button" disabled={busy} onClick={() => setConfirm(false)}>Cancel</button>}
      {active && goal.shortcut && <a className={styles.primary} href={outclassPath(goal.shortcut.href, brandedHost)}>
        Check my starting point <ArrowRight size={16} aria-hidden />
      </a>}
      {active && goal.first && week.length > 0 && <a className={goal.shortcut ? undefined : styles.primary} href={outclassPath(goal.first.href, brandedHost)}>
        {goal.shortcut ? "Start from basics" : pathActions[week[0].kind]} <ArrowRight size={16} aria-hidden />
      </a>}
      {!confirm && <a href={locked || active ? path : preview}>{locked ? "Review current plan" : "Open full path"} <ArrowRight size={15} aria-hidden /></a>}
    </div>
  </section>;
}
