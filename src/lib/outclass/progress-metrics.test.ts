import { describe, expect, it } from "vitest";
import { activeStreak, rollingMastery } from "./progress-metrics";

describe("Outclass progress metrics", () => {
  it("counts upgrades and averages only observed time-to-mastery", () => {
    expect(rollingMastery([
      { upgraded_skills: [{}, {}], observed_mastery_seconds: [86_400, 3 * 86_400] },
      { upgraded_skills: [{}], observed_mastery_seconds: [] },
      { upgraded_skills: [], observed_mastery_seconds: [] },
    ])).toEqual({ upgraded: 3, averageDays: 2 });
    expect(rollingMastery([])).toEqual({ upgraded: 0, averageDays: null });
  });

  it("ends a streak after a full missed UTC day", () => {
    const midnight = Date.parse("2026-12-02T00:00:00Z");
    expect(activeStreak(3, "2026-12-01", midnight)).toBe(3);
    expect(activeStreak(3, "2026-11-30", midnight)).toBe(0);
    expect(activeStreak(3, null, midnight)).toBe(0);
  });
});
