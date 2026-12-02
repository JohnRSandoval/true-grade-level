import {
  ArrowUpRight, BookmarkCheck, Check, CircleGauge, Compass, Flame, Gem, Hourglass,
  Medal, Network, Orbit, Route, Trophy, type LucideIcon,
} from "lucide-react";
import type { OutclassAchievement } from "@/lib/outclass/types";

const medals: Record<string, [LucideIcon, string]> = {
  "first-map": [Compass, "blue"],
  "first-mastery": [Gem, "mint"],
  "first-bridge": [Route, "blue"],
  "first-review": [BookmarkCheck, "mint"],
  "first-upgrade": [ArrowUpRight, "mint"],
  "three-day-streak": [Flame, "gold"],
  "seven-day-streak": [Flame, "gold"],
  "five-skills": [Medal, "gold"],
  "three-subjects": [Network, "blue"],
  "six-subjects": [Orbit, "blue"],
  "cross-domain-transfer": [Route, "mint"],
  "grade-leap": [CircleGauge, "mint"],
  "polymath-explorer": [Orbit, "blue"],
  "full-spectrum": [Hourglass, "gold"],
};

function BadgeMedal({ id }: { id: string }) {
  const [Icon, tone] = medals[id] ?? [Trophy, "gold"];
  return (
    <svg className="oc-badge-medal" data-tone={tone} viewBox="0 0 64 68" aria-hidden="true">
      <path className="oc-medal-ribbon" d="M20 36 15 64l10-5 7 6 5-25m6-4 6 28-10-5-7 6-5-25" />
      <path className="oc-medal-rim" d="M32 2 53 13v25L32 50 11 38V13Z" />
      <path className="oc-medal-face" d="M32 8 48 17v18l-16 9-16-9V17Z" />
      <Icon x={22} y={16} size={20} strokeWidth={1.9} />
    </svg>
  );
}

type Progress = { value: number; target: number };

export function BadgeShelf({ badges, earned, progress }: {
  badges: OutclassAchievement[];
  earned: string[];
  progress: Record<string, Progress>;
}) {
  const owned = new Set(earned);
  const ordered = [...badges].sort((a, b) => Number(owned.has(b.id)) - Number(owned.has(a.id)));
  const total = ordered.filter(badge => owned.has(badge.id)).length;

  return (
    <section className="oc-app-panel" aria-labelledby="oc-badges-heading">
      <header className="oc-badge-heading">
        <h1 id="oc-badges-heading">Badges</h1>
        {ordered.length > 0 && <p>{total} of {ordered.length} unlocked</p>}
      </header>
      {ordered.length ? (
        <ul className="oc-badge-shelf">
          {ordered.map(badge => {
            const unlocked = owned.has(badge.id);
            const { value, target } = progress[badge.id] ?? { value: 0, target: 1 };
            const current = Math.max(0, Math.min(value, target));
            return (
              <li key={badge.id} className="oc-badge-tile" data-earned={unlocked}>
                <BadgeMedal id={badge.id} />
                <h2>{badge.title}</h2>
                <p>{badge.description}</p>
                {unlocked ? <span className="oc-badge-earned"><Check size={15} aria-hidden="true" /> Unlocked</span> : (
                  <div className="oc-badge-meter">
                    <progress value={current} max={target} aria-label={badge.title + " unlock progress"} />
                    <span>{current} / {target}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : <p className="oc-review-unavailable">Badges are unavailable right now.</p>}
    </section>
  );
}
