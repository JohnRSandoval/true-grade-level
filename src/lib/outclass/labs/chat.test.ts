import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { DashboardNode } from "../dashboard";
import { topicGraph } from "../topic-graphs";
import { labs } from "./catalog";
import { labForTopic, labMenu } from "./chat";

const catalog = [...readFileSync("supabase/seed_outclass.sql", "utf8")
  .matchAll(/^  \('math', '([a-z0-9-]+)', '((?:[^']|'')+)', '([a-z_]+)', ([.\d]+), ([.\d-]+), '\{([^}]*)\}'\)/gm)]
  .map(([, slug, title, tier, grade, difficulty, parents]): DashboardNode => ({
    id: slug, subject_id: "math", slug, title: title.replaceAll("''", "'"), tier: tier as DashboardNode["tier"],
    grade_equivalent: Number(grade), irt_difficulty: Number(difficulty), prerequisite_ids: parents.split(",").filter(Boolean),
    status: "unmapped", masteryProbability: 0,
  }));

function skill(slug: string, overrides: Partial<DashboardNode> = {}): DashboardNode {
  const node = catalog.find(item => item.slug === slug);
  if (!node) throw new Error("Missing seeded skill " + slug);
  return { ...node, ...overrides };
}

describe("Otto math lab menu", () => {
  it("matches every related math skill exactly, including alternate entry points", () => {
    for (const lab of labs) {
      for (const slug of lab.skills) {
        const node = skill(slug);
        expect(labForTopic(node)).toBe(lab);
        expect(labForTopic({ slug, subject_id: "science" })).toBeUndefined();
        expect(labMenu([node], null)).toEqual([{
          slug, title: node.title, reason: lab.question, subject: "math", graph: !!topicGraph(slug),
        }]);
      }
    }
    for (const slug of ["math-probability", "math-slope-extra", "slope", "MATH-SLOPE", "constructor", ""]) {
      expect(labForTopic({ slug, subject_id: "math" })).toBeUndefined();
    }
  });

  it("uses one real skill per lab and preserves the gallery defaults when grade is unknown", () => {
    const menu = labMenu([...catalog].reverse(), null);
    expect(menu.map(choice => choice.slug)).toEqual(labs.map(lab => lab.skills[0]));
    expect(menu.map(choice => choice.reason)).toEqual(labs.map(lab => lab.question));
    expect(labMenu(catalog, null)).toEqual(menu);
  });

  it("ranks by proximity even at grade zero and respects fractional levels", () => {
    expect(labMenu(catalog, 0)[0].slug).toBe("math-fraction-units");
    expect(labMenu(catalog, 7.75)[0].slug).toBe("math-slope");
    expect(labMenu(catalog, 8)[0].slug).toBe("math-linear-graphs");
    const menu = labMenu(catalog, 6);
    expect(menu.map(choice => choice.slug)).toEqual([
      "math-fractions", "math-mean", "math-simple-probability", "math-equations", "math-slope", "math-rectangle-area",
    ]);
  });

  it("prioritizes observed gaps and ongoing practice without exposing evidence or gating exploration", () => {
    const nodes = Object.freeze([
      skill("math-linear-graphs"),
      skill("math-equations", { status: "mastered", masteryProbability: 0.98 }),
      skill("math-slope", { status: "in_progress", prerequisite_ids: ["missing"] }),
      skill("math-fractions"),
      skill("math-fraction-units", { status: "gap", id: "private-id", title: "Partition a whole",
        missedPrompts: ["Private question"], masteryProbability: 0.21 }),
    ]);
    const menu = labMenu(nodes, 8);
    expect(menu.map(choice => choice.slug)).toEqual(["math-fraction-units", "math-slope", "math-equations"]);
    expect(menu[0]).toEqual({
      slug: "math-fraction-units", title: "Partition a whole", subject: "math", graph: false,
      reason: "Can two different cuts make the same share?",
    });
    expect(menu[1].graph).toBe(true);
    expect(JSON.stringify(menu)).not.toMatch(/private|mastery|prerequisite|status/i);
  });

  it("omits missing labs, unrelated math topics and other subjects without inventing a fallback", () => {
    const unrelated = [skill("math-probability"), skill("math-slope", { subject_id: "arts" })];
    expect(labMenu([], 6)).toEqual([]);
    expect(labMenu(unrelated, 7)).toEqual([]);
    const only = skill("math-median");
    expect(labMenu([only, ...unrelated, only], 12).map(choice => choice.slug)).toEqual(["math-median"]);
  });
});
