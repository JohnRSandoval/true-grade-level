"use client";

import { useId, useState } from "react";
import type { ProgressPoint } from "@/lib/outclass/progression";

const dateLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });

export function ProgressionChart({ points }: { points: ProgressPoint[] }) {
  const [days, setDays] = useState<7 | 30>(7);
  const [metric, setMetric] = useState<"xp" | "upgrades">("xp");
  const id = useId();
  const visible = points.slice(-days);
  const peak = Math.max(1, ...visible.map(point => point[metric]));
  const hasActivity = visible.some(point => point[metric] > 0);
  const label = metric === "xp" ? "XP" : "skill upgrades";
  return (
    <section className="oc-progression" aria-labelledby={id}>
      <header>
        <h2 id={id}>Activity</h2>
        <div className="oc-progression-ranges" role="group" aria-label="Activity period">
          {([7, 30] as const).map(range => <button key={range} type="button" aria-pressed={days === range}
            onClick={() => setDays(range)}>{range} days</button>)}
        </div>
      </header>
      <div className="oc-activity-metrics" role="group" aria-label="Choose a metric" aria-live="polite">
        {(["xp", "upgrades"] as const).map(key => (
          <button type="button" key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>
            <strong>{visible.reduce((sum, day) => sum + day[key], 0).toLocaleString("en-US")}</strong>
            {key === "xp" ? "XP earned" : "Skills upgraded"}
          </button>
        ))}
      </div>
      {hasActivity ? <ul className="oc-activity-chart" data-days={days} aria-label={label + " per day"}>
        {visible.map(({ date, ...values }, index) => {
          const when = new Date(date);
          const value = values[metric];
          const description = dateLabel.format(when) + ", " + value + " " + label;
          return <li key={date} title={description}>
            <span className="sr-only">{description}</span>
            <span aria-hidden="true" style={{ height: value / peak * 100 + "%" }} data-empty={!value} />
            <small aria-hidden="true">{days === 7 ? weekday.format(when) : [1, 10, 19, 28].includes(index) ? dateLabel.format(when) : ""}</small>
          </li>;
        })}
      </ul> : <p className="oc-activity-empty">
        {metric === "xp" ? "Finish a lesson or an assessment to see your XP here." : "When you improve a skill, it’ll show up here."}
      </p>}
    </section>
  );
}
