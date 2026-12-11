import { subjectCoverage } from "./learning-plan";
import { graphForLearner } from "./dashboard";
import { choiceQuality } from "./choice-quality";
import { strandFor } from "./strands";
import { skillCases } from "./skill-cases";
import { skillCheckCompanions } from "./skill-check-companions";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededLesson } from "./generation/fallback";
import { bridgeActivity, guidedPractice } from "./lessons/guided";
import { isUsableLesson, lessonSchemaForWidget, questionSchema, type Question } from "./generation/schemas";
import type { OutclassSkillNode, OutclassWidget } from "./types";

// Exercise the actual fallback graph without requiring a database or a generation provider.
const graph = readFileSync("supabase/seed_outclass.sql", "utf8");
const bank = readFileSync("supabase/seed_outclass_items.sql", "utf8");
const nodes = new Map<string, OutclassSkillNode>();
const items = new Map<string, Question>();
const transfers: [string, string, string, OutclassWidget][] = [];

function fields(row: string) {
  return Array.from(row.matchAll(/'((?:[^']|'')*)'/g), match => match[1].replaceAll("''", "'"));
}

for (const row of graph.split("\n")) {
  if (!row.trimStart().startsWith("('")) continue;
  const [subject, slug, title, tier, refs] = fields(row);
  if (refs?.startsWith("{")) {
    const [, grade, difficulty] = row.match(/, ([\d.]+), ([-\d.]+), '\{/) ?? [];
    nodes.set(slug, {
      id: slug, slug, title, subject_id: subject as OutclassSkillNode["subject_id"],
      tier: tier as OutclassSkillNode["tier"], grade_equivalent: Number(grade), irt_difficulty: Number(difficulty),
      prerequisite_ids: refs.slice(1, -1).split(",").filter(Boolean),
    });
  } else if (tier && subject.includes("-")) {
    transfers.push([subject, slug, title, tier as OutclassWidget]);
  }
}

for (const row of bank.split("\n")) {
  if (!row.trimStart().startsWith("('")) continue;
  const [slug, prompt, answer, a, b, c, explanation] = fields(row);
  items.set(slug, questionSchema.parse({ prompt, options: [answer, a, b, c], correctIndex: 0,
    explanation, estimatedSeconds: 35, transferHook: "Explain how to check the result." }));
}

function validateBridge(source: string, target: string, concept: string, widget: OutclassWidget) {
  const label = source + " → " + target;
  expect(nodes.has(source) && nodes.has(target), label).toBe(true);
  const lesson = seededLesson(nodes.get(source)!, nodes.get(target)!, items.get(source)!, items.get(target)!, concept, widget);
  expect(lesson, label).toBeTruthy();
  const parsed = lessonSchemaForWidget(widget).parse(lesson);
  expect(isUsableLesson(parsed, widget), label).toBe(true);
  const guided = guidedPractice(source, target, parsed, { variant: 0 });
  expect(bridgeActivity(1, guided).total, label).toBeGreaterThanOrEqual(9);
}

describe("starter curriculum", () => {
  it("maps every skill to a topic and screens the entire authored bank for answer cues", () => {
    const longest = [0, 0, 0], shortest = [0, 0, 0];
    for (const [slug, question] of items) {
      expect(strandFor(slug).id, slug).not.toMatch(/\/other$/);
      const probes = [question.options, skillCheckCompanions[slug]!.slice(1), ...skillCases[slug]!.map(p => p.slice(1))];
      for (const [index, options] of probes.entries()) {
        expect(choiceQuality(options, 0), slug + " #" + index).toBeGreaterThanOrEqual(0.5);
        const lengths = options.map(o => o.length);
        const tie = 1 / lengths.filter(n => n === lengths[0]).length;
        if (lengths[0] === Math.max(...lengths)) longest[Math.min(index, 2)] += tie;
        if (lengths[0] === Math.min(...lengths)) shortest[Math.min(index, 2)] += tie;
      }
    }
    // Include ties with uniform selection, e.g. 1/2 for two longest options.
    for (const strategy of [longest, shortest]) {
      expect(strategy[0] / items.size).toBeLessThan(0.3);
      expect(strategy[1] / items.size).toBeLessThan(0.3);
      expect(strategy[2] / (3 * items.size)).toBeLessThan(0.3);
    }
    const math = [...nodes.values()].filter(n => n.subject_id === "math");
    expect(new Set(math.map(n => strandFor(n.slug).id)).size).toBeGreaterThanOrEqual(15);
  });

  it("can keep checking every skill in one subject at a time, starting at kindergarten", () => {
    const skills = graphForLearner([...nodes.values()], []);
    for (const subject of new Set(skills.map(n => n.subject_id))) {
      let previous: string | undefined;
      const total = skills.filter(n => n.subject_id === subject).length;
      for (let i = 0; i < total; i++) {
        const coverage = subjectCoverage(skills, subject, 0, previous);
        expect(coverage.checked, subject).toBe(i);
        const next = skills.find(n => n.id === coverage.next?.id);
        expect(next, subject + " after " + previous).toMatchObject({ status: "unmapped", subject_id: subject });
        next!.status = "mastered";
        previous = next!.id;
      }
      expect(subjectCoverage(skills, subject, 0, previous)).toMatchObject({ checked: total, total, next: null });
    }
  });

  it("screens giveaway wording while preserving short numeric options", () => {
    for (const set of [
      ["May depend on sample size", "Always larger", "Never changes", "Impossible"],
      ["Try again", "All of the above", "Leave", "Wait"],
      ["Yes", "No", " YES ", "Maybe"],
      ["The water cycle redistributes water over the planet by evaporation.", "Wind", "Pressure", "Sunlight"],
    ]) expect(choiceQuality(set, 0)).toBeLessThan(0.5);
    expect(choiceQuality(["−0.00001", "0", "1", "3/2"], 0)).toBe(1);
  });

  it("can teach every prerequisite path offline, with no cycles or missing questions", () => {
    expect([...items.keys()].sort()).toEqual([...nodes.keys()].sort());
    for (const node of nodes.values()) {
      const parents = node.prerequisite_ids;
      expect(new Set(parents).size).toBe(parents.length);
      for (const id of parents) {
        const parent = nodes.get(id);
        expect(parent?.subject_id, id).toBe(node.subject_id);
        expect(parent?.grade_equivalent, id).toBeLessThan(node.grade_equivalent);
        validateBridge(id, node.slug, "Practice with a new example.", "visual_bridge");
      }
    }
    expect(nodes.get("math-linear-graphs")?.prerequisite_ids).toContain("math-slope");
    expect(nodes.get("math-probability")?.prerequisite_ids).toContain("math-simple-probability");
    expect(nodes.get("math-trig")?.prerequisite_ids).toContain("math-similarity");
  });

  it("supplies runnable cross-subject transfers, including expression tests and visual checkpoints", () => {
    const paths = new Set<string>();
    for (const [source, target, concept, widget] of transfers) {
      expect(nodes.get(source)?.subject_id).not.toBe(nodes.get(target)?.subject_id);
      validateBridge(source, target, concept, widget);
      paths.add(source + "/" + target);
    }
    expect(paths.size).toBe(transfers.length);
    expect(paths.has("math-volume/science-density")).toBe(true);
    expect(paths.has("math-equal-groups/arts-beat")).toBe(true);
  });
});
