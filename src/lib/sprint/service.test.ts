import { describe, expect, it, vi } from "vitest";
import { sprintAttemptSchema, sprintCommandSchema, type SprintAnswer, type SprintAttempt } from "./contract";
import { optionalSprintProbes, scoreSprint, sprintProgress } from "./service";

vi.mock("server-only", () => ({}));

const answer: SprintAnswer = {
  item_id: "971bb1c9-3f9c-46b5-b065-de3feb3fea64",
  skill_node_id: "43d8ae43-444d-4210-a5f0-91f059941d60",
  subject: "math", difficulty: 2.6, tier: "college", itemGrade: 18,
  prompt: "Choose the value.", options: ["A", "B", "C", "D"],
  correctIndex: 0, explanation: "Solve for the unknown.", skillTitle: "Solve equations", mentalMathOnly: false,
  choice: null, correct: null, responseMs: 12_000,
};
const timestamp = "2026-12-02T18:00:00.000Z";
const attempt: SprintAttempt = {
  id: "43d8ae43-444d-4210-a5f0-91f059941d62", owner_hash: "a".repeat(64), schema_version: 2,
  created_at: timestamp, updated_at: timestamp, version: 0,
  completed_at: null, result_json: null, share_token: null, public_snapshot: null,
  state: {
    grade: 18, challengeToken: null,
    subjects: [{ id: "math", title: "Math" }, { id: "arts", title: "Arts" }],
    responses: [],
    extraQuestions: null,
    question: {
      id: answer.item_id, skillNodeId: answer.skill_node_id, grade: answer.itemGrade, subject: answer.subject,
      tier: answer.tier, difficulty: answer.difficulty, prompt: answer.prompt, options: answer.options,
      correctIndex: answer.correctIndex, explanation: answer.explanation, mentalMathOnly: false, skillTitle: answer.skillTitle,
    },
  },
};

describe("public sprint", () => {
  it("allows one extra probe per subject when the pace supports it", () => {
    expect(optionalSprintProbes(6, 100_000)).toBe(6);
    expect(optionalSprintProbes(6, 144_000)).toBe(3);
    expect(optionalSprintProbes(6, 179_000)).toBe(0);
  });

  it("persists explicit skips as review evidence without estimating an unmeasured subject", () => {
    const scored = scoreSprint({ ...attempt.state, responses: [
      answer, { ...answer, choice: 0, correct: true },
    ] }, 22_000);
    expect(scored).toMatchObject({
      schema_version: 2, signal: "math", sampled: 2, correctCount: 1, missedCount: 0,
      subjects: { math: { score: 100, grade: 18 }, arts: { score: null, grade: null } },
    });
  });

  it("keeps old skipped questions available without recommending gap repair for skips", () => {
    const result = scoreSprint({ ...attempt.state, responses: [answer, { ...answer, choice: 1, correct: false }] }, 12_000);
    const restored = sprintAttemptSchema.parse({ ...attempt, result_json: { ...result, missedCount: 2 } });
    expect(restored.result_json?.missedCount).toBe(1);
    expect(restored.result_json?.responses.map(a => a.correct)).toEqual([null, false]);
  });

  it("shows a pending prompt while keeping the assigned answer and explanation private", () => {
    const progress = sprintProgress(attempt, new Date(timestamp));
    expect(progress.question).toEqual({
      id: answer.item_id, prompt: answer.prompt, options: answer.options, subjectTitle: "Math", mentalMathOnly: false,
    });
    expect(progress.idleRemainingMs).toBe(20 * 60_000);
  });

  it("accepts old result links as challenges without accepting a private attempt ID", () => {
    expect(sprintCommandSchema.safeParse({ action: "start", grade: 0, challengeToken: "spiky-12abef" }).success).toBe(true);
    expect(sprintCommandSchema.safeParse({ action: "start", grade: 18, challengeToken: attempt.id }).success).toBe(false);
  });
});
