import type { OutclassAchievement, OutclassUserAchievement } from "./types";

export const badgeRarities = ["bronze", "silver", "gold", "iridescent"] as const;
export type BadgeRarity = (typeof badgeRarities)[number];
export type EarnedBadge = Pick<OutclassUserAchievement, "achievement_id" | "unlocked_at">;
export type ShowcaseBadge = Pick<OutclassAchievement, "id" | "title" | "rarity">;
export type BadgeProgress = { value: number; target: number };

export const rarityNames: Record<BadgeRarity, string> = {
  bronze: "Bronze", silver: "Silver", gold: "Gold", iridescent: "Iridescent",
};

export function showcaseBadges(badges: OutclassAchievement[], earned: EarnedBadge[], pinned: string[] | null) {
  const byId = new Map(badges.map(badge => [badge.id, badge]));
  const owned = new Set(earned.map(badge => badge.achievement_id));
  const automatic = [...earned].sort((a, b) =>
    badgeRarities.indexOf(byId.get(b.achievement_id)?.rarity ?? "bronze")
      - badgeRarities.indexOf(byId.get(a.achievement_id)?.rarity ?? "bronze")
    || Date.parse(b.unlocked_at) - Date.parse(a.unlocked_at)
    || a.achievement_id.localeCompare(b.achievement_id)).map(badge => badge.achievement_id);
  return (pinned ?? automatic).filter(id => owned.has(id)).flatMap(id => {
    const badge = byId.get(id);
    return badge ? [{ id: badge.id, title: badge.title, rarity: badge.rarity }] : [];
  }).slice(0, 3);
}

export function almostThere<T extends Pick<OutclassAchievement, "id" | "title">>(
  badges: T[], earned: ReadonlySet<string>, progress: Record<string, BadgeProgress>,
) {
  return badges.flatMap(badge => {
    const item = progress[badge.id];
    return earned.has(badge.id) || !item || item.target <= 0 || item.value <= 0
      ? [] : [{ badge, value: Math.min(item.value, item.target), target: item.target }];
  }).sort((a, b) => b.value / b.target - a.value / a.target || a.badge.title.localeCompare(b.badge.title)).slice(0, 3);
}
