"use client";

import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { useState, useTransition } from "react";
import { dailyBridgeBonusXp, dailyBridgeGoals, type DailyBridgeGoal, type DailyBridgeProgress } from "@/lib/outclass/daily-goal";

export function DailyGoalRing({ progress, endpoint }: { progress: DailyBridgeProgress; endpoint: string }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [saving, setSaving] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const { target, completed, bonusXp } = progress;
  const pending = saving || refreshing;
  const reached = completed >= target;
  const fraction = Math.min(1, completed / target);

  async function saveGoal(goal: DailyBridgeGoal) {
    if (pending || goal === target) return;
    setSaving(true);
    setMessage("");
    const failure = "Your daily goal couldn't be saved. Try again.";
    try {
      const response = await fetch(endpoint, { method: "POST", body: new URLSearchParams({ target: String(goal) }) });
      const body = await response.json().catch(() => null);
      if (!response.ok || body?.target !== goal) {
        setMessage(typeof body?.error === "string" ? body.error : failure);
        return;
      }
      startTransition(() => router.refresh());
    } catch {
      setMessage(failure);
    } finally {
      setSaving(false);
    }
  }

  const status = bonusXp > 0 ? `+${bonusXp} XP earned` : reached ? "Goal reached" : `+${dailyBridgeBonusXp} XP when you reach your goal`;
  return (
    <section className="oc-daily-goal" data-reached={reached} aria-labelledby="oc-daily-goal-heading">
      <h2 id="oc-daily-goal-heading">Daily goal</h2>
      <div className="oc-daily-goal-dial" aria-hidden="true">
        <svg viewBox="0 0 104 104">
          <circle cx="52" cy="52" r="45" />
          <motion.circle className="oc-daily-goal-arc" cx="52" cy="52" r="45" pathLength="100" transform="rotate(-90 52 52)"
            strokeDasharray="100" initial={false} animate={{ strokeDashoffset: 100 - fraction * 100, opacity: fraction ? 1 : 0 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 185, damping: 23 }} />
        </svg>
        <strong>{completed}<span> / {target}</span></strong>
      </div>
      <p className="oc-daily-goal-progress" aria-live="polite">{completed} of {target} {target === 1 ? "lesson" : "lessons"} today</p>
      <p className="oc-daily-goal-bonus">{status}</p>
      <div className="oc-daily-goal-controls"><span>Lessons per day</span>
      <div className="oc-daily-goal-choices" role="group" aria-label="Lessons per day" aria-busy={pending}>
        {dailyBridgeGoals.map(goal => (
          <button key={goal} type="button" aria-pressed={goal === target}
            aria-label={`Set goal to ${goal} ${goal === 1 ? "lesson" : "lessons"} per day`}
            disabled={pending} onClick={() => void saveGoal(goal)}>
            {goal}
          </button>
        ))}
      </div>
      </div>
      {message && <p className="oc-daily-goal-error" role="alert">{message}</p>}
    </section>
  );
}
