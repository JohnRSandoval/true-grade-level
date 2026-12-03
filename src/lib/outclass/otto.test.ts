import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mapNudge, rankedPlacements } from "./otto";
import { starterSubjects } from "./subjects";

describe("Otto’s shared map and poses", () => {
  it("uses observed placements, including kindergarten, for the strongest and lowest subjects", () => {
    const grades = { math: 0, science: null, engineering: 13.5 };
    expect(rankedPlacements(grades)).toEqual([{ subject: "engineering", grade: 13.5 }, { subject: "math", grade: 0 }]);
    expect(mapNudge(grades, starterSubjects)).toContain("College Yr 1 Engineering strength to explore Kindergarten Math");
    expect(mapNudge({ science: null }, starterSubjects)).toContain("Start with a baseline");
    expect(mapNudge({ math: 7, science: 7 }, starterSubjects)).toContain("build on your Math skills");
  });

  it("serves the exact transparent iOS assets for all eight poses", () => {
    for (const pose of ["idle_1", "idle_2", "idle_3", "idle_4", "welcome", "celebrating", "encouraging", "thinking"]) {
      const source = readFileSync(`ios/Outclass/Assets.xcassets/mascot_${pose}.imageset/pose.png`);
      expect(readFileSync(`public/outclass/otto/${pose}.png`).equals(source)).toBe(true);
    }
  });
});
