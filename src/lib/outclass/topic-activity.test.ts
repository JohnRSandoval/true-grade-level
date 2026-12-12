import { describe, expect, it, vi } from "vitest";
import type { DashboardNode } from "./dashboard";
import { topicActivity } from "./topic-activity";

vi.mock("server-only", () => ({}));

const node: DashboardNode = {
  id: "topic", slug: "test-topic", title: "Compare evidence", subject_id: "reading", tier: "middle_school",
  grade_equivalent: 6, irt_difficulty: 0, prerequisite_ids: [], masteryProbability: 0, status: "unmapped",
};
const signal = new AbortController().signal;
const first = {
  prompt: "What did Mina pack?", options: ["A coat", "A scarf", "A jacket", "A glove"], correctIndex: 1,
  explanation: "She put a scarf in the bag.",
};
const giveaway = {
  ...first, prompt: "What was the weather like?",
  options: ["Rainy", "Cold, because Mina bundled up before leaving the house", "Windy", "Sunny"],
};

function generate(kind: "game" | "lesson", second: typeof first) {
  const data = kind === "game" ? { kind, title: "Clues", rounds: [first, second] }
    : { kind, title: "Clues", steps: [
      { heading: "Read", body: "Mina packed a scarf.", check: first },
      { heading: "Infer", body: "She bundled up.", check: second },
    ] };
  return topicActivity(node, kind, [], async () => JSON.stringify(data), signal);
}

describe.each(["game", "lesson"] as const)("generated topic %s", kind => {
  it("rejects cosmetic repeats even if the choices change order", async () => {
    const repeated = { ...first, prompt: "**WHAT  did Mina\npack!**", options: [...first.options].reverse(), correctIndex: 2 };
    await expect(generate(kind, repeated)).rejects.toMatchObject({ status: 503 });
  });

  it("rejects a uniquely long explanatory answer", async () => {
    await expect(generate(kind, giveaway)).rejects.toMatchObject({ status: 503 });
  });

  it.each([2, 3, 4])("keeps distinct prompts and valid %i-choice checks", async length => {
    const second = { ...first, prompt: "What did Mina leave behind?", options: first.options.slice(0, length), correctIndex: 0 };
    await expect(generate(kind, second)).resolves.toMatchObject({ activity: { kind } });
  });
});

it("keeps math rounds that differ by operator and numeric answer lengths", async () => {
  const round = { prompt: "Evaluate $2+3$.", options: ["5", "2", "3", "1"], correctIndex: 0, explanation: "Add." };
  const other = { ...round, prompt: "Evaluate $2-3$.", options: ["-1", "-3", "3", "1"], explanation: "Subtract." };
  const game = { kind: "game", title: "Change the operation", rounds: [round, other] };
  await expect(topicActivity(node, "game", [], async () => game, signal)).resolves.toMatchObject({ activity: game });
});

it.each(["game", "lesson", "graph"] as const)("serves the existing quadratic %s without generation", async kind => {
  const provider = vi.fn();
  const reply = await topicActivity({ ...node, slug: "math-quadratics" }, kind, [], provider, signal);
  expect(reply.activity.kind).toBe(kind);
  expect(provider).not.toHaveBeenCalled();
});
