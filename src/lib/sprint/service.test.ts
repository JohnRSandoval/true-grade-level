import { describe, expect, it, vi } from "vitest";
import { sprintAttemptSchema, sprintCommandSchema, type SprintAnswer, type SprintAttempt } from "./contract";
import { continueSprint, scoreSprint, sprintProgress, startSprint } from "./service";
import { readOpenSprint, updateSprint } from "./store";

vi.mock("server-only", () => ({}));
vi.mock("./store", () => ({ readOpenSprint: vi.fn(), updateSprint: vi.fn() }));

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
  it("resumes a saved check after days without resetting or shortening its follow-ups", async () => {
    const now = new Date(Date.parse(timestamp) + 3 * 86_400_000);
    const old: SprintAttempt = { ...attempt, version: 5,
      state: { ...attempt.state, responses: [answer, answer, answer, { ...answer, choice: 1, correct: false }], extraQuestions: 1 } };
    vi.mocked(readOpenSprint).mockResolvedValueOnce(old);
    const progress = await startSprint(old.owner_hash, { action: "start", grade: 1, challengeToken: null }, now);
    expect(progress).toMatchObject({ id: old.id, revision: 5, sampled: 4, total: 6, canFinish: true, elapsedSeconds: 259200 });
    const read = await continueSprint(old, { action: "read", attemptId: old.id }, now);
    expect(read.progress).toEqual(progress);
    expect(updateSprint).not.toHaveBeenCalled();
  });

  it("allows a voluntary finish only after the core round and at least one scored response", async () => {
    const now = new Date(Date.parse(timestamp) + 60 * 60_000);
    const finish = { action: "finish", attemptId: attempt.id, revision: 0 } as const;
    const measured = { ...answer, correct: true, choice: 0 };
    for (const responses of [[measured, measured, measured], [answer, answer, answer, answer]]) {
      const open = { ...attempt, state: { ...attempt.state, responses } };
      expect(sprintProgress(open, now).canFinish).toBe(false);
      await expect(continueSprint(open, finish, now)).rejects.toMatchObject({ status: 400 });
    }
    const responses = [measured, answer, answer, answer];
    const ready = { ...attempt, state: { ...attempt.state, responses } };
    expect((await continueSprint(ready, { ...finish, revision: 2 }, now)).stale).toBe(true);
    expect(updateSprint).not.toHaveBeenCalled();
    vi.mocked(updateSprint).mockImplementationOnce(async (original, changes) =>
      ({ ...original, ...changes, version: original.version + 1 }));
    const { progress } = await continueSprint(ready, finish, now);
    expect(progress).toMatchObject({ sampled: 4, total: 4, question: null, completed: true, canFinish: false });
    expect(updateSprint).toHaveBeenCalledWith(ready, expect.objectContaining({
      completed_at: now.toISOString(), result_json: expect.objectContaining({ responses, durationSeconds: 3600, sampled: 4, correctCount: 1, missedCount: 0 }),
    }));
    expect(sprintCommandSchema.safeParse(finish).success).toBe(true);
    expect(sprintCommandSchema.safeParse({ ...finish, elapsedSeconds: 12 }).success).toBe(false);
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
    expect(progress.canFinish).toBe(false);
    expect(progress.elapsedSeconds).toBe(0);
  });

  it("accepts old result links as challenges without accepting a private attempt ID", () => {
    expect(sprintCommandSchema.safeParse({ action: "start", grade: 0, challengeToken: "spiky-12abef" }).success).toBe(true);
    expect(sprintCommandSchema.safeParse({ action: "start", grade: 18, challengeToken: attempt.id }).success).toBe(false);
  });
});
