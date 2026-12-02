import {
  ArrowUpRight, BookmarkCheck, CircleGauge, Compass, Flame, Gem, Hourglass,
  Medal, Network, Orbit, Route, Trophy, type LucideIcon,
} from "lucide-react";
import { rarityNames, type BadgeRarity, type ShowcaseBadge } from "@/lib/outclass/badges";
import "./badges.css";

const icons: Record<string, LucideIcon> = {
  "first-map": Compass, "first-mastery": Gem, "first-bridge": Route, "first-review": BookmarkCheck,
  "first-upgrade": ArrowUpRight, "three-day-streak": Flame, "seven-day-streak": Flame, "five-skills": Medal,
  "three-subjects": Network, "six-subjects": Orbit, "cross-domain-transfer": Route,
  "grade-leap": CircleGauge, "polymath-explorer": Orbit, "full-spectrum": Hourglass,
};

export function BadgeMedal({ id, rarity }: { id: string; rarity: BadgeRarity }) {
  const Icon = icons[id] ?? Trophy;
  return (
    <svg className="oc-badge-medal" data-rarity={rarity} viewBox="0 0 64 68" aria-hidden="true">
      <path className="oc-medal-ribbon" d="M20 36 15 64l10-5 7 6 5-25m6-4 6 28-10-5-7 6-5-25" />
      <path className="oc-medal-rim" d="M32 2 53 13v25L32 50 11 38V13Z" />
      <path className="oc-medal-face" d="M32 8 48 17v18l-16 9-16-9V17Z" />
      <Icon x={22} y={16} size={20} strokeWidth={1.9} />
    </svg>
  );
}

export function BadgeShowcase({ badges }: { badges: ShowcaseBadge[] }) {
  if (!badges.length) return null;
  return <section className="oc-badge-showcase" aria-label="Showcase badges">
    <h2>Showcase badges</h2>
    <ul>
      {badges.map(badge => <li key={badge.id} data-rarity={badge.rarity}>
        <BadgeMedal id={badge.id} rarity={badge.rarity} />
        <span><strong>{badge.title}</strong><small>{rarityNames[badge.rarity]}</small></span>
      </li>)}
    </ul>
  </section>;
}
