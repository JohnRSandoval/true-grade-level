"use client";

import { useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { ProgressPoint } from "@/lib/outclass/progression";

const metricColors = { xp: "#83bfff", upgrades: "#8ae0bd" } as const;
const dateLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

export function ProgressionChart({ points }: { points: ProgressPoint[] }) {
  const [days, setDays] = useState<7 | 30>(7);
  const reduce = useReducedMotion();
  const id = useId();
  const windowPoints = points.slice(-days);
  const { xp, upgrades, date } = windowPoints.at(-1) ?? { xp: 0, upgrades: 0, date: "" };
  const total = windowPoints.reduce((accumulated, item) => ({
    xp: accumulated.xp + item.xp, upgrades: accumulated.upgrades + item.upgrades,
  }), { xp: 0, upgrades: 0 });
  const hasEvidence = total.xp > 0 || total.upgrades > 0;
  const forecast = hasEvidence && windowPoints.filter(point => point.xp || point.upgrades).length === 1 && (xp > 0 || upgrades > 0);
  const series = (["xp", "upgrades"] as const).map(metric => {
    let count = 0;
    const peak = Math.max(1, total[metric] + (forecast ? total[metric] : 0));
    const chartPoints = windowPoints.map((point, index) => {
      count += point[metric];
      return [17 + index / Math.max(1, windowPoints.length - 1) * (forecast ? 530 : 586), 146 - count / peak * 120];
    });
    return { metric, color: metricColors[metric], chartPoints };
  });

  return (
    <section className="oc-progression" aria-labelledby={id + "-heading"}>
      <header>
        <h2 id={id + "-heading"}>Progression over time</h2>
        <div className="oc-progression-ranges" role="group" aria-label="Progression time range">
          {([7, 30] as const).map(range => <button key={range} type="button" aria-pressed={days === range}
            aria-label={range + " days"} onClick={() => setDays(range)}>{range}D</button>)}
        </div>
      </header>
      <dl className="oc-progression-legend" aria-live="polite">
        <div><dt>XP earned</dt><dd>{total.xp.toLocaleString("en-US")}</dd></div>
        <div><dt>Skills upgraded</dt><dd>{total.upgrades.toLocaleString("en-US")}</dd></div>
      </dl>
      <svg viewBox="0 0 620 156" preserveAspectRatio="none" role="img" aria-labelledby={id + "-chart-title"}>
        <title id={id + "-chart-title"}>{`Over ${days} days, ${total.xp} XP earned and ${total.upgrades} skills upgraded. Each line uses its own scale.`}</title>
        <defs><linearGradient id={id + "-xp"} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
          <stop offset="0%" stopColor={metricColors.xp} stopOpacity=".27" /><stop offset="100%" stopColor={metricColors.xp} stopOpacity="0" />
        </linearGradient></defs>
        {[26, 66, 106, 146].map(y => <line key={y} className="oc-progression-grid" x1="17" x2="603" y1={y} y2={y} />)}
        {series.map(({ metric, color, chartPoints }) => {
          if (!chartPoints.length || (!total[metric] && metric === "upgrades")) return null;
          const line = chartPoints.map(([x, y]) => x + "," + y).join(" ");
          const [endX, endY] = chartPoints.at(-1)!;
          return <motion.g key={metric + days} initial={reduce ? false : { opacity: .45 }} animate={{ opacity: 1 }}
            transition={{ duration: reduce ? 0 : .18 }}>
            {metric === "xp" && total.xp > 0 && <polygon points={`17,146 ${line} ${endX},146`} fill={`url(#${id}-xp)`} />}
            <polyline points={line} fill="none" stroke={color} strokeWidth={metric === "xp" ? 4.2 : 2.1} vectorEffect="non-scaling-stroke" />
            <circle cx={endX} cy={endY} r={metric === "xp" ? 5.5 : 3.5} fill={color} />
            {forecast && total[metric] > 0 && <line x1={endX} y1={endY} x2={603} y2={26}
              stroke={color} strokeWidth={1.5} strokeDasharray="5 4" strokeDashoffset={metric === "xp" ? 0 : 4} />}
          </motion.g>;
        })}
      </svg>
      {date && <div className="oc-progression-dates" aria-hidden="true">
        <span>{dateLabel.format(new Date(windowPoints[0].date))}</span><span>{dateLabel.format(new Date(date))}</span>
      </div>}
      <p className="oc-progression-note">{!hasEvidence ? "Complete an activity to earn your first point."
        : forecast ? "Dashed lines show tomorrow if today’s pace holds." : "Totals build over the selected period."}</p>
    </section>
  );
}
