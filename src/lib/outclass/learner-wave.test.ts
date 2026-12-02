import { describe, expect, it } from "vitest";
import { almostThere, showcaseBadges } from "./badges";
import { progressionSeries, utcProgressionStart } from "./progression";
import type { OutclassAchievement } from "./types";

describe("learner activity and badges", () => {
  it("uses UTC days and counts actual XP and skill receipts", () => {
    const now = Date.parse("2026-12-01T18:00:00Z");
    const points = progressionSeries([
      { occurred_at: "2026-11-30T23:59:00Z", xp_awarded: 10, upgraded_skills: [] },
      { occurred_at: "2026-11-30T16:05:00-08:00", xp_awarded: 20, upgraded_skills: ["math", "arts"] },
      { occurred_at: "2026-12-01T17:40:00Z", xp_awarded: 5, upgraded_skills: null },
      { occurred_at: "2026-12-01T22:00:00Z", xp_awarded: 100, upgraded_skills: [1] },
    ], now);
    expect(utcProgressionStart(now, 7)).toBe("2026-11-25T00:00:00.000Z");
    expect(points).toHaveLength(30);
    expect(points.slice(-2)).toEqual([
      { date: "2026-11-30", xp: 10, upgrades: 0 },
      { date: "2026-12-01", xp: 25, upgrades: 2 },
    ]);
  });

  it("defaults to rare earned badges and distinguishes an empty custom showcase", () => {
    const badges: OutclassAchievement[] = [
      { id: "first", title: "First", description: "", rarity: "bronze" },
      { id: "silver", title: "Silver", description: "", rarity: "silver" },
      { id: "gold", title: "Gold", description: "", rarity: "gold" },
      { id: "locked", title: "Locked", description: "", rarity: "iridescent" },
    ];
    const earned = badges.slice(0, 3).map(badge => ({ achievement_id: badge.id, unlocked_at: "2026-12-01T00:00:00Z" }));
    expect(showcaseBadges(badges, earned, null).map(badge => badge.id)).toEqual(["gold", "silver", "first"]);
    expect(showcaseBadges(badges, earned, []).map(badge => badge.id)).toEqual([]);
    expect(showcaseBadges(badges, earned, ["locked", "first"]).map(badge => badge.id)).toEqual(["first"]);
    expect(almostThere(badges, new Set(["first"]), {
      first: { value: 8, target: 8 }, silver: { value: 1, target: 7 }, gold: { value: 1, target: 3 }, locked: { value: 0, target: 6 },
    }).map(item => item.badge.id)).toEqual(["gold", "silver"]);
  });
});
