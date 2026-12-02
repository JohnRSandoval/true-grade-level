"use client";

import { ArrowRight, Bookmark, BookmarkCheck, Check } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { almostThere, rarityNames, type BadgeProgress, type EarnedBadge } from "@/lib/outclass/badges";
import { outclassPath } from "@/lib/outclass/routing";
import type { OutclassAchievement } from "@/lib/outclass/types";
import { BadgeMedal } from "./BadgeMedal";

const unlockedDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

function badgeAction(id: string, brandedHost: boolean, practice: string) {
  switch (id) {
    case "polymath-explorer":
      return { href: outclassPath("/diagnostic?duration=60", brandedHost), label: "Map more subjects" };
    case "grade-leap":
      return { href: outclassPath("/diagnostic?duration=15", brandedHost), label: "Start a baseline" };
    case "three-day-streak": case "seven-day-streak":
      return { href: outclassPath("/dashboard", brandedHost), label: "Continue the daily path" };
    case "three-subjects": case "six-subjects":
      return { href: outclassPath("/dashboard?tab=map", brandedHost), label: "Open your skill map" };
    default:
      return { href: practice, label: "Practice another skill" };
  }
}

export function BadgeShelf({ badges, earned, progress, selected, endpoint, brandedHost, practice }: {
  badges: OutclassAchievement[];
  earned: EarnedBadge[];
  progress: Record<string, BadgeProgress>;
  selected: string[];
  endpoint: string | null;
  brandedHost: boolean;
  practice: string;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [pinned, setPinned] = useState(selected);
  const [saving, setSaving] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  useEffect(() => setPinned(selected), [selected]);
  const stamps = new Map(earned.map(item => [item.achievement_id, item.unlocked_at]));
  const owned = new Set(stamps.keys());
  const spotlight = almostThere(badges, owned, progress);
  const ordered = [...badges].sort((a, b) => Number(owned.has(b.id)) - Number(owned.has(a.id)));

  async function toggle(badge: OutclassAchievement) {
    if (!endpoint || saving) return;
    const pin = !pinned.includes(badge.id);
    setSaving(badge.id);
    setFeedback(null);
    const failure = "Your showcase couldn’t be updated. Try again.";
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: badge.id, pinned: pin }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(result?.ids)) throw new Error(result?.error ?? failure);
      setPinned(result.ids);
      setFeedback({ text: badge.title + (pin ? " was pinned." : " was unpinned.") });
      router.refresh();
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : failure, error: true });
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="oc-app-panel" aria-labelledby="oc-badges-heading">
      <header className="oc-badge-heading">
        <h1 id="oc-badges-heading">Badges</h1>
        {ordered.length > 0 && <p>{owned.size} of {ordered.length} unlocked</p>}
      </header>
      {spotlight.length > 0 && <section className="oc-almost-there" aria-labelledby="oc-almost-heading">
        <h2 id="oc-almost-heading">Almost there</h2>
        <ul>
          {spotlight.map(({ badge, value, target }) => {
            const action = badgeAction(badge.id, brandedHost, practice);
            return <li key={badge.id}>
              <strong>{badge.title}</strong>
              <div className="oc-almost-meter" role="progressbar" aria-label={badge.title}
                aria-valuemin={0} aria-valuenow={value} aria-valuemax={target}>
                <motion.span initial={reduce ? false : { width: "0%" }} animate={{ width: value / target * 100 + "%" }}
                  transition={{ duration: reduce ? 0 : .3, ease: "easeOut" }} />
              </div>
              <span>{value} / {target}</span>
              <Link href={action.href}>{action.label} <ArrowRight size={14} aria-hidden="true" /></Link>
            </li>;
          })}
        </ul>
      </section>}
      {endpoint && <div className="oc-badge-pinning">
        <p>{pinned.length} of 3 showcase badges pinned. Pins appear on your profile and shared map.</p>
        <p role={feedback?.error ? "alert" : "status"} data-error={feedback?.error || undefined}>{feedback?.text}</p>
      </div>}
      {ordered.length ? <ul className="oc-badge-shelf">
        {ordered.map(badge => {
          const unlockedAt = stamps.get(badge.id);
          const isPinned = pinned.includes(badge.id);
          const rarity = badge.rarity ?? "bronze";
          const { value, target } = progress[badge.id] ?? { value: 0, target: 1 };
          const current = Math.max(0, Math.min(value, target));
          return (
            <li key={badge.id} className="oc-badge-tile" data-earned={Boolean(unlockedAt)} data-rarity={rarity}>
              <BadgeMedal id={badge.id} rarity={rarity} />
              <span className="oc-badge-rarity">{rarityNames[rarity]}</span>
              <h2>{badge.title}</h2>
              <p>{badge.description}</p>
              {unlockedAt ? <>
                <span className="oc-badge-earned"><Check size={15} aria-hidden="true" />
                  <time dateTime={unlockedAt}>Unlocked {unlockedDate.format(new Date(unlockedAt))}</time>
                </span>
                {endpoint && <button type="button" className="oc-pin-badge" aria-pressed={isPinned}
                  aria-label={(isPinned ? "Unpin " : "Pin ") + badge.title}
                  disabled={saving !== null} onClick={() => void toggle(badge)}>
                  {isPinned ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
                  {isPinned ? "Pinned" : "Pin badge"}
                </button>}
              </> : (
                <div className="oc-badge-meter">
                  <progress value={current} max={target} aria-label={badge.title + " unlock progress"} />
                  <span>{current} / {target}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul> : <p className="oc-review-unavailable">Badges are unavailable right now.</p>}
    </section>
  );
}
