import { randomUUID } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import type { PilotAttempt } from "@/lib/pilot-types";
import { POST as start } from "./route";
import { GET as read, POST as update } from "./[slug]/route";

let saved: PilotAttempt | undefined;
vi.mock("@/lib/pilot-owner", () => ({
  getPilotOwnerToken: async () => "test-token",
  getPilotOwner: async () => "test-owner",
  hashOwner: () => "test-owner",
}));
vi.mock("@/lib/pilot-storage", () => ({
  ATTEMPT_ID: /^[a-f0-9-]{36}$/,
  createPilotAttempt: async (attempt: PilotAttempt) => (saved = attempt),
  readOwnedAttempt: async (id: string, owner: string) =>
    saved?.id === id && saved.owner_hash === owner ? saved : null,
  updatePilotAttempt: async (attempt: PilotAttempt, patch: Partial<PilotAttempt>) =>
    (saved = { ...attempt, ...patch, version: attempt.version + 1 }),
}));

function request(body: Record<string, unknown>) {
  return new Request("http://localhost/api/sessions", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
}

afterEach(() => {
  vi.useRealTimers();
  saved = undefined;
});

it.each([["sprint_12", 12], ["deep_48", 48]] as const)(
  "resumes %s after a day away and finishes only on the final answer",
  async (mode, total) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const time = Date.parse("2026-12-11T00:00:00Z");
    vi.setSystemTime(time);
    const id = randomUUID();
    const context = { params: Promise.resolve({ slug: id }) };
    const initial = await start(request({ id, mode }));
    expect(initial.status).toBe(201);
    let progress = await initial.json();
    const seen = new Set<string>();
    for (let index = 0; index < total; index++) {
      if (index === 1) {
        vi.setSystemTime(time + 86_400_000);
        // Older tabs still send resumeSaved. They must not get a 409 and reset the check.
        const resumed = await start(request({ id, mode, resumeSaved: true }));
        expect(resumed.status).toBe(200);
        expect(await resumed.json()).toEqual({ ...progress, elapsedSeconds: 86_400 });
      }
      expect(progress).toMatchObject({ id, completed: false, total, sampled: index });
      seen.add(progress.question.id);
      const answer = await update(request({
        action: "answer", questionId: progress.question.id, sampled: index, revision: progress.revision, choice: 0,
      }), context);
      expect(answer.status).toBe(200);
      progress = await answer.json();
    }
    expect(seen.size).toBe(total);
    expect(progress).toMatchObject({ completed: true, sampled: total, question: null, elapsedSeconds: 86_400 });
    vi.setSystemTime(time + 2 * 86_400_000);
    expect(await (await read(new Request("http://localhost"), context)).json()).toEqual(progress);
  },
);
