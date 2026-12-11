import type { DashboardBridge } from "./dashboard";
import type { OutclassSubjectId } from "./types";

const day = 86_400_000;
export type ProgressPoint = { date: string; xp: number; upgrades: number };

export function utcProgressionStart(now: number, days: number) {
  return new Date(Math.floor(now / day) * day - (days - 1) * day).toISOString();
}

export function progressionSeries(events: readonly {
  occurred_at: string; xp_awarded: number; upgraded_skills: unknown;
}[], now: number): ProgressPoint[] {
  const start = Date.parse(utcProgressionStart(now, 30));
  const points = Array.from({ length: 30 }, (_, index) => ({
    date: new Date(start + day * index).toISOString().slice(0, 10), xp: 0, upgrades: 0,
  }));
  for (const event of events) {
    const moment = Date.parse(event.occurred_at);
    if (moment > now) continue;
    const point = points[Math.floor((moment - start) / day)];
    if (!point) continue;
    point.xp += event.xp_awarded;
    point.upgrades += Array.isArray(event.upgraded_skills) ? event.upgraded_skills.length : 0;
  }
  return points;
}

export function mixedDailyPath(bridges: DashboardBridge[], focus: OutclassSubjectId[], completedToday: number) {
  const best = new Map<OutclassSubjectId, DashboardBridge>();
  for (const bridge of bridges) {
    if (!best.has(bridge.target.subject_id)) best.set(bridge.target.subject_id, bridge);
  }
  const representatives = [...best.values()];
  // Rotate between subjects of equal urgency. Keep a confirmed gap ahead
  // of exploration even after the learner has completed today's first lesson.
  const urgency = { gap: 0, in_progress: 1, unmapped: 2, mastered: 3 };
  representatives.sort((left, right) =>
    urgency[left.target.status] - urgency[right.target.status]
    || Number(focus.includes(right.target.subject_id)) - Number(focus.includes(left.target.subject_id))
    || Number(right.source.subject_id !== right.target.subject_id) - Number(left.source.subject_id !== left.target.subject_id));
  const path = representatives.slice(0, 3);
  if (!path.length) return path;
  const urgent = path.filter(bridge => bridge.target.status === path[0].target.status);
  const offset = completedToday % urgent.length;
  return [...urgent.slice(offset), ...urgent.slice(0, offset), ...path.slice(urgent.length)];
}
