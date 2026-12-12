import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { DashboardNode } from "./dashboard";
import { starterSubjects } from "./subjects";
import { discoverTopics } from "./topic-discovery";
import { topicGraph } from "./topic-graphs";

function skill(slug: string, values: Partial<DashboardNode> = {}): DashboardNode {
  return {
    slug, id: slug, title: slug, subject_id: "math", grade_equivalent: 7, tier: "middle_school",
    status: "unmapped", masteryProbability: 0, irt_difficulty: -0.5, prerequisite_ids: [], ...values,
  };
}

const base = { grades: {}, focus: [], currentGrade: 7 };

describe("Otto topic discovery", () => {
  it("builds on direct evidence without recommending inferred foundations or exposing learner data", () => {
    const nodes = [
      skill("math-fractions", { title: "Compare fractions" }),
      skill("math-ratios", { id: "private-id", title: "Use ratios", status: "mastered",
        masteryProbability: 0.95, prerequisite_ids: ["math-fractions"] }),
      skill("math-slope", { title: "Find slope", grade_equivalent: 7.75, prerequisite_ids: ["private-id"] }),
      skill("math-percents", { status: "in_progress" }),
      skill("math-limits", { status: "gap", missedPrompts: ["Private prompt"] }),
      skill("math-volume", { missedPrompts: ["Private prompt"] }),
    ];
    expect(discoverTopics({ ...base, nodes })).toEqual([{
      slug: "math-slope", title: "Find slope", subject: "math",
      reason: "You’ve mastered “Use ratios”. Mark two points on a line.",
    }]);
  });

  it.each(["gap", "in_progress"] as const)("a %s blocks an entire branch, even through joins", status => {
    const nodes = [
      skill("joined", { prerequisite_ids: ["ready", "blocked"] }),
      skill("ready", { status: "mastered" }),
      skill("blocked", { prerequisite_ids: ["foundation"] }),
      skill("foundation", { status }),
      skill("missing", { prerequisite_ids: ["missing-id"] }),
      skill("cycle-a", { prerequisite_ids: ["cycle-b"] }),
      skill("cycle-b", { prerequisite_ids: ["cycle-a"] }),
    ];
    expect(discoverTopics({ ...base, nodes })).toEqual([]);
  });

  it("uses the measured subject grade ahead of the school grade, including zero, and never pads with distant skills", () => {
    const nodes = [skill("math-ratios"), skill("math-limits", { grade_equivalent: 13 }),
      skill("math-count-and-compare", { grade_equivalent: 0 })];
    expect(discoverTopics({ ...base, nodes, grades: { math: 0 } }).map(t => t.slug)).toEqual(["math-count-and-compare"]);
    expect(discoverTopics({ ...base, nodes, grades: { math: 13 } }).map(t => t.slug)).toEqual(["math-limits"]);
    expect(discoverTopics({ ...base, nodes, grades: { math: 10 } })).toEqual([]);
  });

  it("orders focus areas first, includes distinct subjects, and rotates without modifying the graph", () => {
    const nodes = [skill("math-mean"), skill("math-median"), skill("math-angles"), skill("math-powers"),
      skill("writing-structure", { subject_id: "writing" }), skill("science-evidence", { subject_id: "science" })];
    const input = { ...base, nodes, focus: ["writing" as const] };
    const first = discoverTopics(input);
    expect(first[0].subject).toBe("writing");
    expect(new Set(first.map(t => t.subject)).size).toBe(3);
    const exclude = first.map(t => t.slug);
    const second = discoverTopics({ ...input, subject: "math", exclude });
    expect(second).toHaveLength(3);
    expect(second.every(t => t.subject === "math" && !exclude.includes(t.slug))).toBe(true);
    expect(discoverTopics({ ...input, nodes: [...nodes].reverse() })).toEqual(first);
    expect(discoverTopics({ ...input, exclude: nodes.map(n => n.slug) })).toEqual([]);
  });

  it("offers an interactive graph when it breaks a tie, without outranking a better level match", () => {
    const nodes = [skill("math-median"), skill("math-powers")];
    expect(discoverTopics({ ...base, nodes })[0].slug).toBe("math-powers");
    nodes[1].grade_equivalent++;
    expect(discoverTopics({ ...base, nodes })[0].slug).toBe("math-median");
  });
});

// Use actual graph edges. Requiring proof of every ancestor would leave a
// new learner with only kindergarten choices, regardless of starting grade.
const catalog = [...readFileSync("supabase/seed_outclass.sql", "utf8")
  .matchAll(/^  \('([a-z]+)', '([a-z0-9-]+)', '(.+)', '[a-z_]+', ([.\d]+), [.\d-]+, '\{([^}]*)\}'\)/gm)]
  .map(([, subject, slug, title, grade, parents]) => skill(slug, {
    subject_id: subject as DashboardNode["subject_id"], title, grade_equivalent: Number(grade),
    prerequisite_ids: parents.split(",").filter(Boolean),
  }));

it("offers graphable math at sixth-grade entry and after mastering linear graphs in tenth grade", () => {
  const first = discoverTopics({ nodes: catalog, grades: {}, currentGrade: 6, focus: ["math"] });
  expect(first[0].subject).toBe("math");
  expect(topicGraph(first[0].slug)).toBeDefined();
  const nodes = catalog.map(node => node.slug === "math-linear-graphs"
    ? { ...node, status: "mastered" as const, masteryProbability: 0.96 } : node);
  const next = discoverTopics({ nodes, grades: { math: 10 }, currentGrade: 10, focus: ["math"] });
  expect(next[0]).toMatchObject({ slug: "math-quadratics", reason: expect.stringContaining("Represent a linear relationship") });
  expect(topicGraph(next[0].slug)).toBeDefined();
});

it("offers relevant cold starts throughout the real curriculum without labeling unknown skills as gaps", () => {
  expect(discoverTopics({ ...base, nodes: catalog, currentGrade: null })).toHaveLength(3);
  for (const { id: subject } of starterSubjects) {
    for (let grade = 0; grade <= 18; grade++) {
      const topics = discoverTopics({ ...base, nodes: catalog, currentGrade: grade, subject });
      expect(topics.length).toBeGreaterThan(0);
      expect(topics.length).toBeLessThanOrEqual(3);
      for (const topic of topics) {
        expect(topic.subject).toBe(subject);
        const offset = catalog.find(node => node.slug === topic.slug)!.grade_equivalent - grade;
        expect(offset).toBeGreaterThanOrEqual(-2);
        expect(offset).toBeLessThanOrEqual(1);
        expect(topic.reason).not.toMatch(/\bgap\b|mastered|weakness/i);
        expect(topic.reason.length).toBeLessThanOrEqual(115);
      }
    }
  }
});
