import Link from "next/link";
import { Award, Flame } from "lucide-react";
import type { ProgressCelebration as Celebration } from "@/lib/outclass/achievements";
import { outclassPath } from "@/lib/outclass/routing";
import type { OutclassAchievement } from "@/lib/outclass/types";
import { OutclassCard } from "../ui/OutclassCard";
import { TactileLink } from "../ui/TactileButton";
import { ProgressCelebration } from "./ProgressCelebration";

export function ProgressPanels({
  brandedHost, xp, streak, upgraded, averageDays, badges, earned, review, event,
}: {
  brandedHost: boolean;
  xp: number;
  streak: number;
  upgraded: number;
  averageDays: number | null;
  badges: OutclassAchievement[];
  earned: string[];
  review: { id: string; title: string } | null;
  event: Celebration | null;
}) {
  const earnedSet = new Set(earned);
  const timeLabel = averageDays === null ? "Waiting for more practice"
    : averageDays < 1 ? "Under a day on average" : `${averageDays.toFixed(1)} days on average`;

  return (
    <section className="oc-progress-panels" aria-label="Learning progress">
      {event && <ProgressCelebration event={event} badges={badges.filter(badge => event.badgeIds.includes(badge.id))} />}
      <OutclassCard className="oc-progress-card">
        <h2>Learning velocity</h2>
        <dl className="oc-progress-stats">
          <div><dt>Skills upgraded in 7 days</dt><dd>{upgraded}</dd></div>
          <div><dt>Current streak</dt><dd><Flame size={18} aria-hidden="true" /> {streak} days</dd></div>
          <div><dt>Total XP</dt><dd>{xp}</dd></div>
        </dl>
        <p className="oc-time-to-mastery">Time to mastery · {timeLabel}</p>
      </OutclassCard>
      <OutclassCard className="oc-progress-card">
        <h2>2-Min Retention Check</h2>
        {review ? <>
          <p>Ready to review {review.title}.</p>
          <TactileLink href={outclassPath(`/review/${review.id}`, brandedHost)}>Start review</TactileLink>
        </> : <p>You’re caught up. New reviews appear here as skills become due.</p>}
      </OutclassCard>
      <OutclassCard className="oc-progress-card">
        <details className="oc-badge-drawer">
          <summary><Award size={18} aria-hidden="true" /> Achievements <span>{earned.length} unlocked</span></summary>
          {badges.length ? <ul>
            {badges.map(badge => <li key={badge.id}>
              <strong>{badge.title}</strong>
              <span>{earnedSet.has(badge.id) ? "Unlocked" : "Locked"}</span>
              <p>{badge.description}</p>
            </li>)}
          </ul> : <p>Achievements will appear when your progress loads.</p>}
        </details>
      </OutclassCard>
      <Link className="oc-inline-link" href={outclassPath("/onboarding", brandedHost)}>Update learning preferences</Link>
    </section>
  );
}
