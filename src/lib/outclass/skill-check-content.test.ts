import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { skillCheckCompanions } from "./skill-check-companions";
import { starterPracticeSteps } from "./skill-practice-steps";

describe("starter skill checks", () => {
  it("provides a second probe and three specific practice steps for every starter node", () => {
    const seed = readFileSync("supabase/seed_outclass_items.sql", "utf8");
    const slugs = [...seed.matchAll(/^\s+\('([a-z][a-z-]+)', /gm)].map(([, slug]) => slug).sort();
    expect(Object.keys(skillCheckCompanions).sort()).toEqual(slugs);
    expect(Object.keys(starterPracticeSteps).sort()).toEqual(slugs);
    for (const slug of slugs) {
      const [prompt, ...choices] = skillCheckCompanions[slug]!;
      expect(prompt).not.toBe("");
      expect(new Set(choices).size).toBe(4);
      expect(new Set(starterPracticeSteps[slug]).size).toBe(3);
    }
  });
});
