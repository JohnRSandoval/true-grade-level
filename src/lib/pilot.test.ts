import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { diagnosticProgress, getExampleResult, getNextQuestion, isSavedSprintExpired, makeShareSnapshot, optionOrder, resultEvidence, rewindDiagnosticAttempt, scoreAttempt } from "./pilot-diagnostic";
import { lessonView, recordLessonAnswer } from "./pilot-lesson";
import { parseMarketingSignup, saveMarketingSignup } from "./pilot-marketing";
import { makeAnswerReview, parseReportEmail } from "./pilot-report";
import { createPilotAttempt, listRecentUnfinishedAttempts, readOwnedAttempt, readPublicSnapshot, updatePilotAttempt } from "./pilot-storage";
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
  it("only expires saved unfinished sprints after 20 minutes without answer activity", () => {
    const attempt = newAttempt();
    const justBefore = new Date("2026-11-30T20:19:59.999Z");
    const timeout = new Date("2026-11-30T20:20:00.000Z");
    expect(isSavedSprintExpired(attempt, justBefore)).toBe(false);
    expect(isSavedSprintExpired(attempt, timeout)).toBe(true);
    expect(isSavedSprintExpired({ ...attempt, state: { ...attempt.state, openedAt: justBefore.toISOString() } }, timeout)).toBe(false);
    expect(isSavedSprintExpired({ ...attempt, completed_at: start.toISOString() }, timeout)).toBe(false);
    expect(isSavedSprintExpired({ ...attempt, state: { ...attempt.state, mode: "deep_48" } }, timeout)).toBe(false);
  });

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

  it("rewinds to the same question and option order while protecting carried and revealed answers", () => {
    const attempt = newAttempt();
    const next = getNextQuestion(attempt)!;
    const original = diagnosticProgress(attempt, start);
    const response = { questionId: next.id, selectedIndex: next.correctIndex, responseMs: 2000 };
    attempt.state.responses = [response];
    expect(getNextQuestion(attempt)?.id).not.toBe(next.id);

    const rewindAt = new Date(start.getTime() + 3000);
    const rewind = rewindDiagnosticAttempt(attempt, rewindAt)!;
    expect(rewind.state.openedAt).toBe(rewindAt.toISOString());
    expect(diagnosticProgress({ ...attempt, ...rewind }, rewindAt).question).toEqual(original.question);

    const carried = { ...attempt, state: { ...attempt.state, mode: "deep_48" as const, carried: 1 } };
    expect(rewindDiagnosticAttempt(carried, rewindAt)).toBeNull();

    const pending: PilotAttempt = {
      ...attempt, completed_at: rewindAt.toISOString(),
      state: { ...attempt.state, revealStatus: "pending", finishedSeconds: 3 },
    };
    const reopened = rewindDiagnosticAttempt(pending, rewindAt);
    expect(reopened?.completed_at).toBeNull();
    expect(reopened?.state.revealStatus).toBeUndefined();
    expect(reopened?.state.finishedSeconds).toBeUndefined();
    expect(rewindDiagnosticAttempt({
      ...pending, state: { ...pending.state, revealStatus: "skipped" },
    }, rewindAt)).toBeNull();
  });

  it("makes subject estimates available for the two synthetic demo profiles only", () => {
    for (const id of ["demo-maya", "demo-dev"]) {
      const example = getExampleResult(id)!;
      expect(resultEvidence(example).every((subject) => subject.estimatedGrade)).toBe(true);
    }
    expect(getExampleResult(newAttempt().id)).toBeNull();
    expect(getExampleResult("demo-other")).toBeNull();
  });

  it("keeps the subject map visible while withholding answer keys until the report opens", () => {
    const example = getExampleResult("demo-maya")!;
    const full = resultEvidence(example);
    const locked = resultEvidence(example, false);
    expect(locked).toEqual(full.map((subject) => ({
      ...subject, skills: subject.skills.map((skill) => ({ ...skill, review: undefined })),
    })));
    expect(JSON.stringify(locked)).not.toContain("explanation");

    const report = makeAnswerReview(example);
    expect(report.missed).toHaveLength(example.totalQuestions - example.correctCount);
    expect(report.priorities.length).toBeGreaterThan(0);
    expect(parseReportEmail(" LEARNER@example.com ")).toBe("learner@example.com");
    expect(parseReportEmail("invalid")).toBeNull();
  });

  it("lists only unfinished checks started within the three-minute admin window", async () => {
    const temporary = await mkdtemp(path.join(os.tmpdir(), "tgl-active-checks-"));
    vi.stubEnv("PILOT_LOCAL_STORE_PATH", path.join(temporary, "pilot.json"));
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("SUPABASE_SECRET_KEY", "");

    try {
      const oldest = newAttempt();
      const recent = { ...newAttempt(), created_at: new Date(start.getTime() + 1000).toISOString() };
      const completed = { ...newAttempt(), completed_at: recent.created_at };
      const earlier = { ...newAttempt(), created_at: new Date(start.getTime() - 1).toISOString() };
      const now = new Date(start.getTime() + 180_000);
      const future = { ...newAttempt(), created_at: new Date(now.getTime() + 1).toISOString() };
      for (const attempt of [oldest, recent, completed, earlier, future]) await createPilotAttempt(attempt);

      expect((await listRecentUnfinishedAttempts(now)).map((attempt) => attempt.id)).toEqual([recent.id, oldest.id]);
    } finally {
      vi.unstubAllEnvs();
      await rm(temporary, { recursive: true, force: true });
    }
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
