import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { diagnosticProgress, getNextQuestion, makeShareSnapshot, optionOrder, resultEvidence, scoreAttempt } from "./pilot-diagnostic";
import { lessonView, recordLessonAnswer } from "./pilot-lesson";
import { parseMarketingSignup, saveMarketingSignup } from "./pilot-marketing";
import { createPilotAttempt, readOwnedAttempt, readPublicSnapshot, updatePilotAttempt } from "./pilot-storage";
import type { PilotAttempt } from "./pilot-types";

const start = new Date("2026-11-30T20:00:00.000Z");

function newAttempt(): PilotAttempt {
  return {
    id: randomUUID(), owner_hash: "owner-a", created_at: start.toISOString(), completed_at: null,
    version: 0, share_token: null, public_snapshot: null,
    state: { mode: "sprint_12", responses: [], carried: 0, openedAt: start.toISOString(), challengeToken: null },
  };
}

describe("pilot evidence and sharing", () => {
  it("presents the same shuffled options on reload and varies the correct position across attempts", () => {
    const positions = new Set<number>();
    for (let index = 0; index < 64; index++) {
      const attempt = { ...newAttempt(), id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}` };
      const next = getNextQuestion(attempt)!;
      const progress = diagnosticProgress(attempt, start);
      const order = optionOrder(attempt, next);
      expect(new Set(order).size).toBe(4);
      expect(progress.question).toEqual({
        id: next.id, domain: next.domain, skill: next.subSkill,
        prompt: next.prompt, options: order.map((item) => next.options[item]),
      });
      expect(diagnosticProgress(attempt, start)).toEqual(progress);
      positions.add(order.indexOf(next.correctIndex));
    }
    expect([...positions].sort()).toEqual([0, 1, 2, 3]);
  });

  it("keeps attempts owner-only, shares only an aggregate snapshot, and rejects stale writes", async () => {
    const temporary = await mkdtemp(path.join(os.tmpdir(), "tgl-pilot-test-"));
    vi.stubEnv("PILOT_LOCAL_STORE_PATH", path.join(temporary, "pilot.json"));
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

    try {
      const attempt = newAttempt();
      const next = getNextQuestion(attempt)!;
      attempt.state.responses = [{ questionId: next.id, selectedIndex: next.correctIndex, responseMs: 8000 }];
      await createPilotAttempt(attempt);

      expect(await readOwnedAttempt(attempt.id, null)).toBeNull();
      expect(await readOwnedAttempt(attempt.id, "owner-b")).toBeNull();
      expect(await readOwnedAttempt(attempt.id, "owner-a")).toEqual(attempt);
      expect(await readPublicSnapshot(attempt.id)).toBeNull();

      const evidence = resultEvidence(scoreAttempt(attempt));
      expect(evidence.find((subject) => subject.domain === next.domain)?.estimatedGrade).toMatch(/^(Grade|College)/);
      expect(evidence.filter((subject) => subject.estimatedGrade === null)).toHaveLength(3);

      const snapshot = makeShareSnapshot(attempt);
      expect(snapshot.signal).toBeNull();
      expect(Object.keys(snapshot).sort()).toEqual(["sampled", "scores", "signal", "token"]);
      expect(snapshot.token).not.toContain(attempt.id);
      expect(await readPublicSnapshot(snapshot.token)).toBeNull();

      const shared = await updatePilotAttempt(attempt, { share_token: snapshot.token, public_snapshot: snapshot });
      expect(await readPublicSnapshot(snapshot.token)).toEqual(snapshot);
      expect(await updatePilotAttempt(attempt, { state: attempt.state })).toBeNull();
      await updatePilotAttempt(shared!, { share_token: null, public_snapshot: null });
      expect(await readPublicSnapshot(snapshot.token)).toBeNull();
    } finally {
      vi.unstubAllEnvs();
      await rm(temporary, { recursive: true, force: true });
    }
  });

  it("keeps the fresh problem locked for 24 hours and persists the first follow-up answer", () => {
    expect(recordLessonAnswer({}, "practice", 28, start)).toBeNull();
    const starting = recordLessonAnswer({}, "starting", 12, start)!;
    expect(lessonView(starting, start).starting?.correct).toBe(false);
    const practiced = recordLessonAnswer(starting, "practice", 28, start)!;
    expect(practiced.dueAt).toBe("2026-12-01T20:00:00.000Z");
    const early = new Date("2026-12-01T19:59:59.999Z");
    const due = new Date("2026-12-01T20:00:00.000Z");
    expect(lessonView(practiced, early).prompt).toBeNull();
    expect(recordLessonAnswer(practiced, "followUp", 26, early)).toBeNull();
    expect(lessonView(practiced, due).prompt).toContain("tank");
    const complete = recordLessonAnswer(practiced, "followUp", 26, due)!;
    expect(lessonView(complete, due).followUp?.correct).toBe(true);
    expect(recordLessonAnswer(complete, "followUp", 27, due)).toBeNull();
  });

  it("requires an affirmative marketing opt-in and deduplicates contacts by normalized email", async () => {
    const temporary = await mkdtemp(path.join(os.tmpdir(), "tgl-marketing-test-"));
    const contacts = path.join(temporary, "contacts.json");
    vi.stubEnv("PILOT_MARKETING_STORE_PATH", contacts);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

    try {
      const fields = { name: "  Test  Learner ", email: "  Test@EXAMPLE.test ", earlyAccessInterest: true };
      expect(parseMarketingSignup(fields)).toBeNull();
      expect(parseMarketingSignup({ ...fields, consent: true, email: "bad-address" })).toBeNull();
      const signup = parseMarketingSignup({ ...fields, consent: true })!;
      await saveMarketingSignup(signup, start.toISOString());
      await saveMarketingSignup({ ...signup, name: "Duplicate entry" }, new Date(start.getTime() + 1000).toISOString());
      expect(JSON.parse(await readFile(contacts, "utf8"))).toEqual({
        "test@example.test": {
          name: "Test Learner", email: "test@example.test", early_access_interest: true,
          consented_at: start.toISOString(), consent_version: "result_reveal_v2",
          source: "diagnostic_reveal",
        },
      });
    } finally {
      vi.unstubAllEnvs();
      await rm(temporary, { recursive: true, force: true });
    }
  });
});
