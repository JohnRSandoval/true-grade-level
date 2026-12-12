import { expect, it } from "vitest";
import { chatMessage, type Turn } from "./chat-message";

it("keeps the current page batch out of earlier and subsequent conversation text", () => {
  const first: Turn = { role: "user", content: "Explain", photos: ["original"], pageCount: 1 };
  expect(chatMessage([first], new Map())).toEqual({
    turns: [{ role: "user", content: "Explain" }], photos: { images: ["original"], consent: true },
  });
  const reply: Turn = { role: "assistant", content: "Try this." };
  const next: Turn = { role: "user", content: "What about this?", photos: ["new"], pageCount: 1 };
  const data = chatMessage([first, reply, next], new Map());
  expect(data.photos?.images).toEqual(["new"]);
  expect(JSON.stringify(data)).not.toContain("original");
  expect(chatMessage([first, reply, { role: "user", content: "Why?" }], new Map())).not.toHaveProperty("photos");
});

it("includes just the most recent plan edits in a bounded conversation", () => {
  const turn: Turn = { role: "assistant", content: "Your plan", plan: {
    learner: "private", weeklyMinutes: 20, goal: { title: "Old", slug: "old" },
  } as NonNullable<Turn["plan"]> };
  const edits = new Map([[turn, { title: "Matrices", slug: "math-linear-algebra", minutes: 40 }]]);
  const user: Turn = { role: "user", content: "Make a plan", makePlan: true };
  const output = chatMessage([...Array(8).fill([user, turn]).flat(), user], edits);
  expect(output.make_plan).toBe(true);
  expect(output.turns).toHaveLength(13);
  expect(output.turns.at(-2)?.content).toContain("Matrices · math-linear-algebra · 40 minutes");
  expect(JSON.stringify(output)).not.toMatch(/private|Old/);
});
