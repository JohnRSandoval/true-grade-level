import { describe, expect, it, vi } from "vitest";
import type { AdaptiveItem, Evidence } from "@/lib/outclass/adaptive";
import { starterSubjects } from "@/lib/outclass/subjects";
import { sprintCommandSchema, type SprintAnswer, type SprintState } from "./contract";
import { estimateSprintSubject, selectSprintItem } from "./placement";
import { scoreSprint, sprintSubjectOrder } from "./service";

vi.mock("server-only", () => ({}));

function item(grade: number, id = "g" + grade, prerequisites: string[] = []): AdaptiveItem {
  return { id, skillNodeId: id, grade, prerequisiteIds: prerequisites, strandId: "strand-" + (grade % 3),
    difficulty: (grade - 9) / 3.6, tier: grade < 6 ? "elementary" : grade < 9 ? "middle_school" : grade <= 12 ? "high_school" : "college" };
}

function answer(probe: AdaptiveItem, correct: boolean | null): Evidence {
  return { item_id: probe.id, skill_node_id: probe.skillNodeId, itemGrade: probe.grade,
    subject: "math", difficulty: probe.difficulty, tier: probe.tier, strandId: probe.strandId,
    prerequisiteIds: probe.prerequisiteIds, choice: correct === null ? null : correct ? 0 : 1, correct };
}

const bank = Array.from({ length: 19 }, (_, grade) => [0, 1, 2].map(k => item(grade, grade + "-" + k))).flat();

describe("free check placement", () => {
  it("accepts current and legacy starts, enforces the selected subject and rejects invented inputs", () => {
    const start = { action: "start", grade: 8, challengeToken: null };
    for (const extra of [{}, { mode: "quick" }, { mode: "detailed" }, { mode: "focused", subject: "math" }]) {
      expect(sprintCommandSchema.safeParse({ ...start, ...extra }).success).toBe(true);
    }
    for (const extra of [{ mode: "focused" }, { subject: "math" }, { mode: "detailed", subject: "math" },
      { mode: "focused", subject: "made-up" }, { grade: 30 }, { correct: true }, { coreTotal: 1 }]) {
      expect(sprintCommandSchema.safeParse({ ...start, ...extra }).success).toBe(false);
    }
  });

  it("does not invent a level from a high starting grade, a guess, skips or all misses", () => {
    const skip = answer(item(15), null), hit = answer(item(18), true);
    for (const history of [[], [skip], [hit], [skip, hit], [answer(item(18), false), answer(item(16), false)]]) {
      expect(estimateSprintSubject(18, history)).toMatchObject({ grade_equivalent: null, confidence: "preliminary" });
      expect(estimateSprintSubject(18, history).grade_range).toBeUndefined();
    }
    const scored = [answer(item(8), true), answer(item(9), false)];
    expect(estimateSprintSubject(8, [...scored, skip])).toEqual({ ...estimateSprintSubject(8, scored), observed_count: 3 });
    expect(selectSprintItem(bank, 8, scored)).toEqual(selectSprintItem(bank, 8, [...scored, skip]));
  });

  it("probes above success, below a miss, and checks a prerequisite over an equivalent unrelated item", () => {
    const prompt = item(9, "line", ["slope"]);
    const below = item(8, "slope"), above = item(10, "graph", ["line"]);
    expect(selectSprintItem([below, item(8), prompt, above], 9, [answer(prompt, false)])).toBe(below);
    expect(selectSprintItem([below, prompt, above, item(10)], 9, [answer(prompt, true)])).toBe(above);
    expect(selectSprintItem([prompt, { ...above, quality: 0.35 }], 9, [answer(prompt, true)])).toBeUndefined();
  });

  it.each([[3, 10], [16, 9], [10, 3], [8, 16]])("recovers from starting grade %i for a learner at %i", (start, level) => {
    const history: Evidence[] = [];
    for (let step = 0; step < 10; step++) {
      const selected = selectSprintItem(bank, start, history)!;
      expect(history.some(a => a.item_id === selected.id)).toBe(false);
      history.push(answer(selected, selected.grade <= level));
    }
    const result = estimateSprintSubject(start, history);
    expect(Math.abs(result.grade_equivalent! - level)).toBeLessThanOrEqual(1.5);
    expect(result.grade_range![0]).toBeLessThanOrEqual(level);
    expect(result.grade_range![1]).toBeGreaterThanOrEqual(level);
    expect(estimateSprintSubject(start, [...history].reverse()).grade_equivalent).toBe(result.grade_equivalent);
  });

  it("only supports broad, consistent evidence beyond guessing", () => {
    const consistent = [6, 7, 8, 8, 9, 9, 10, 11].map((g, i) => answer(item(g, "skill" + i), g <= 9));
    expect(estimateSprintSubject(9, consistent).confidence).toBe("supported");
    for (const history of [consistent.slice(0, 3), consistent.map(a => ({ ...a, strandId: "one" })),
      consistent.map(a => ({ ...a, skill_node_id: "one" })), consistent.map(a => ({ ...a, correct: true })),
      consistent.map((a, i) => ({ ...a, correct: i % 4 === 0 }))]) {
      expect(estimateSprintSubject(9, history).confidence).not.toBe("supported");
    }
  });

  it("uses the first optional question on missing evidence and keeps the public summaries clean", () => {
    const subjects = starterSubjects.filter(({ id }) => id === "math" || id === "science");
    function response(subject: SprintAnswer["subject"], grade: number, correct: boolean | null): SprintAnswer {
      const q = item(grade);
      return { ...answer(q, correct), itemGrade: grade, subject, prompt: "private", correctIndex: 0,
        skillTitle: "private", mentalMathOnly: false, explanation: "private", options: ["a","b","c","d"], responseMs: 300 };
    }
    const state: SprintState = { grade: 8, mode: "quick", subjects, question: null, extraQuestions: 2, challengeToken: null,
      responses: [response("math", 8, true), response("science", 8, null), response("math", 9, false), response("science", 8, true)] };
    expect(sprintSubjectOrder(state)).toEqual(["science", "math"]);
    const { subjects: scores } = scoreSprint(state, 20_000);
    expect(scores.science.grade).toBeNull();
    expect(scores.math.range).toHaveLength(2);
    expect(scores.math.confidence).toBe("preliminary");
    expect(JSON.stringify(scores)).not.toMatch(/private|strandId|correctIndex|item_id/);
    expect(scoreSprint(state, 100_000).subjects).toEqual(scores);
  });
});
