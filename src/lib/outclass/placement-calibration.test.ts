import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import {
  diagnosticBudgets, initialDiagnosticTheta, mapSubjects, selectAdaptiveItem, subjectEstimates, subjectProbeWindow, type Evidence,
} from "./adaptive";
import { placementOrder } from "./adaptive-order";
import { diagnosticBank, varyPresentation, type Skill, type BankItem } from "./diagnostic-bank";
import { subjectIds } from "./generation/schemas";
import type { OutclassDiagnosticDuration, OutclassSubjectId } from "./types";

// Use actual skill dependencies, authored questions, and the production shuffle.
const skills = [...readFileSync("supabase/seed_outclass.sql", "utf8")
  .matchAll(/^  \('([a-z]+)', '([a-z0-9-]+)', .+, '([a-z_]+)', ([.\d]+), ([.\d-]+), '\{([^}]*)\}'\)/gm)]
  .map(([, subject, slug, tier, grade, difficulty, prerequisites]): Skill => ({
    subject_id: subject as OutclassSubjectId, id: slug, slug, tier: tier as Skill["tier"],
    grade_equivalent: Number(grade), irt_difficulty: Number(difficulty),
    prerequisite_ids: prerequisites.split(",").filter(Boolean),
  }));

const starters = readFileSync("supabase/seed_outclass_items.sql", "utf8").split("\n")
  .filter(row => row.trimStart().startsWith("('"))
  .map(row => {
    const [slug, prompt, answer, a, b, c, explanation] =
      Array.from(row.matchAll(/'((?:[^']|'')*)'/g), match => match[1].replaceAll("''", "'"));
    // Mirror the half-step IRT bands in the SQL insert. The production
    // shuffle handles option order independently of the canonical answer slot.
    const { grade_equivalent: grade, irt_difficulty: irt } = skills.find(skill => skill.id === slug)!;
    const rounded = Math.sign(irt) * Math.round(Math.abs(irt) * 2) / 2;
    return {
      id: "starter:" + slug, generation_key: "starter:" + slug, skill_node_id: slug, is_selectable: true,
      difficulty: grade >= 6 && grade <= 16 ? Math.max(-2, Math.min(2.5, rounded)) : rounded,
      payload_json: { prompt, options: [answer, a, b, c], correctIndex: 0, explanation, estimatedSeconds: 35,
        transferHook: "Explain how to check the result." },
    };
  });

const banks = mapSubjects(subject => diagnosticBank(skills.filter(skill => skill.subject_id === subject), starters));

function response(item: BankItem, choice: number): Evidence {
  return {
    subject: item.subject, choice, correct: choice === item.payload.correctIndex,
    item_id: item.id, skill_node_id: item.skillNodeId, itemGrade: item.grade,
    tier: item.tier, difficulty: item.difficulty, prerequisiteIds: item.prerequisiteIds, strandId: item.strandId,
  };
}

// A fixed-position guesser always picks the first shuffled choice. The
// comparison learner succeeds through a given grade and misses harder probes.
function simulate(
  subject: OutclassSubjectId, start: number, seed: string, duration: OutclassDiagnosticDuration, level?: number,
  single?: { coverage: boolean; missedSkill?: string },
) {
  const pool = banks[subject];
  const priors = initialDiagnosticTheta(start, {});
  const budget = diagnosticBudgets(duration, [], subjectIds, single ? subject : undefined)[subject];
  const history: Evidence[] = [];
  varyPresentation(pool, seed, new Set(), new Set());
  for (let i = 0; i < budget; i++) {
    const estimate = subjectEstimates(priors, history)[subject];
    const window = single?.coverage ? subjectProbeWindow(estimate.theta, start, history) : undefined;
    const item = selectAdaptiveItem(pool, estimate.theta, start, history, duration, window);
    if (!item) break;
    const { correctIndex, options } = item.payload;
    const choice = level === undefined ? placementOrder(seed, i, item.id, correctIndex, options.length)[0]
      : item.grade <= level && item.skillNodeId !== single?.missedSkill ? correctIndex : (correctIndex + 1) % options.length;
    history.push(response(item, choice));
  }
  return { ...subjectEstimates(priors, history)[subject], history };
}

it.each([30, 60] as const)("rarely supports fixed-position guesses in %i-minute assessments", duration => {
  const guesses = subjectIds.flatMap(subject => [0, 2, 5, 8, 11, 15, 18].flatMap(start =>
    Array.from({ length: 8 }, (_, run) => simulate(subject, start, [subject, start, run].join("-"), duration))));
  const supported = guesses.filter(score => score.confidence === "supported");
  expect(supported.length / guesses.length).toBeLessThan(0.06);
  // Even if clipping makes the range look precise, one hit is never enough.
  const loneHits = guesses.filter(score => score.correct_count === 1 && score.answered_count >= 6);
  expect(loneHits.length).toBeGreaterThan(0);
  expect(loneHits.every(score => score.confidence === "preliminary")).toBe(true);
});

it.each([30, 60] as const)("retains confidence in coherent grade boundaries over %i minutes", duration => {
  const estimates = subjectIds.flatMap(subject => [5, 8, 11, 14].flatMap(start =>
    [start - 3, start, start + 3].map(level => simulate(subject, start, [subject, start, level].join("-"), duration, level))));
  const supported = estimates.filter(score => score.confidence === "supported");
  expect(supported.length / estimates.length).toBeGreaterThan(0.75);
});

it("gives less confidence to a reversed skill pattern with the same raw score", () => {
  const priors = initialDiagnosticTheta(8, {});
  const items = [4, 5, 6, 7, 8, 9, 10, 11].map(grade => banks.reading.find(item => item.grade === grade)!);
  function confidence(passEasy: boolean) {
    const history = items.map(item => {
      const { correctIndex } = item.payload;
      return response(item, (item.grade < 8) === passEasy ? correctIndex : (correctIndex + 1) % 4);
    });
    const score = subjectEstimates(priors, history).reading;
    expect(score.correct_count).toBe(4);
    return score.confidence;
  }
  expect(confidence(true)).toBe("supported");
  expect(confidence(false)).toBe("preliminary");
});

it("samples more strands at the same question budget without losing the grade boundary", () => {
  const pairs = subjectIds.flatMap(subject => Array.from({ length: 6 }, (_, run) => {
    const seed = [subject, 8, run].join("-");
    const single = (coverage: boolean) => simulate(subject, 8, seed, 10, 8, { coverage });
    return { baseline: single(false), focused: single(true) };
  }));
  for (const { focused, baseline } of pairs) {
    expect(focused.answered_count).toBe(baseline.answered_count);
    expect(Math.abs(focused.grade_equivalent! - 8)).toBeLessThanOrEqual(1);
  }
  const strands = (mode: "baseline" | "focused") =>
    pairs.reduce((sum, pair) => sum + (pair[mode].sampled_strands ?? 0), 0);
  expect(strands("focused")).toBeGreaterThan(strands("baseline"));
});

it.each([
  ["math", "math-median"], ["science", "science-water-cycle"],
] as const)("checks a hidden %s weakness against a prerequisite immediately after a miss", (subject, missedSkill) => {
  const { history } = simulate(subject, 8, "foundation-" + subject, 10, 8, { coverage: true, missedSkill });
  const index = history.findIndex(answer => answer.skill_node_id === missedSkill && !answer.correct);
  expect(index).toBeGreaterThanOrEqual(0);
  expect(history[index].prerequisiteIds).toContain(history[index + 1]?.skill_node_id);
  expect(history[index + 1].correct).toBe(true);
});

it("rarely supports first-choice guessing in a single subject", () => {
  const guesses = subjectIds.flatMap(subject => [0, 4, 8, 12, 18].flatMap(start =>
    Array.from({ length: 6 }, (_, run) => simulate(subject, start, [subject, start, run].join("-"), 10, undefined,
      { coverage: true }))));
  expect(guesses.filter(score => score.confidence === "supported").length / guesses.length).toBeLessThan(0.06);
});
