import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { diagnosticBudgets, initialDiagnosticTheta } from "./adaptive";
import { createOutclassAdminClient } from "./admin";
import { diagnosticActionSchema } from "./diagnostic-contract";
import { getDiagnosticView, performDiagnosticAction } from "./diagnostic-store";
import { starterSubjects } from "./subjects";
import type { Database, OutclassSubjectId } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("./admin", () => ({ createOutclassAdminClient: vi.fn() }));

it("accepts scoped starts, rejects unknown subjects and preserves the legacy one-subject catalog budget", () => {
  const start = { action: "start", duration: 10, subject: "math" };
  expect(diagnosticActionSchema.parse(start)).toEqual(start);
  expect(diagnosticActionSchema.safeParse({ ...start, subject: "unknown" }).success).toBe(false);
  expect(diagnosticBudgets(10, [], ["math"]).math).toBe(3);
  for (const [duration, count] of [[10, 15], [15, 22], [30, 42], [60, 78]] as const) {
    const budget = diagnosticBudgets(duration, ["reading"], ["math", "reading"], "math");
    expect(budget.math).toBe(count);
    expect(Object.values(budget).filter(Boolean)).toEqual([count]);
  }
});

it("restores each focused assessment and the existing mixed session independently at the same duration", async () => {
  const learner = randomUUID();
  const ids = starterSubjects.map(s => s.id);
  const scopes: (OutclassSubjectId | undefined)[] = [...ids, undefined];
  const sessions = scopes.map((subject, index) => ({
    id: randomUUID(), user_id: learner, status: "in_progress", duration_minutes: 15,
    runner_revision: index + 3, responses_json: [],
    runner_state: {
      version: 1, reportedGrade: 7, focus: [], priors: initialDiagnosticTheta(7, {}),
      ...(subject && { assessedSubjects: [subject], onlySubject: subject }),
      questionId: null, clock: { elapsedMs: 32000 + index, activeSinceMs: null }, breakUntilMs: null, lastBreakAt: 0,
    },
  }));
  // Exercise actual PostgREST filters, including a legacy row that has
  // neither onlySubject nor assessedSubjects. A duration-only query is ambiguous.
  const calls: string[] = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    calls.push((init?.method ?? "GET") + " " + url.pathname);
    const q = url.searchParams;
    const match = (key: string, value: string) => !q.has(key) || q.get(key) === "eq." + value;
    let results = sessions.filter(row => q.get("user_id") === "eq." + row.user_id && match("id", row.id)
      && match("duration_minutes", String(row.duration_minutes)) && match("status", row.status));
    for (const filter of q.getAll("runner_state")) {
      const conditions = Object.entries(JSON.parse(filter.slice("cs.".length)));
      results = results.filter(row => conditions.every(([key, value]) =>
        row.runner_state[key as keyof typeof row.runner_state] === value));
    }
    if (q.get("runner_state->>onlySubject") === "is.null") results = results.filter(row => !row.runner_state.onlySubject);
    return Response.json(results);
  };
  vi.mocked(createOutclassAdminClient).mockReturnValue(createClient<Database>("https://outclass.test", "test-key", {
    global: { fetch }, auth: { autoRefreshToken: false, persistSession: false },
  }));

  for (const session of sessions) {
    const subject = session.runner_state.onlySubject;
    const view = await getDiagnosticView(learner, { duration: 15, subject });
    expect(view).toMatchObject({ id: session.id, revision: session.runner_revision, running: false,
      elapsedMs: session.runner_state.clock.elapsedMs, remainingMs: 900000 - session.runner_state.clock.elapsedMs });
    expect(ids.filter(id => view!.budget[id] > 0)).toEqual(subject ? [subject] : ids);
    expect(await performDiagnosticAction(learner, { action: "start", duration: 15, subject })).toEqual(view);
    expect(await getDiagnosticView(learner, { id: session.id })).toEqual(view);
  }
  expect(await getDiagnosticView(randomUUID(), { id: sessions[0].id })).toBeNull();
  expect(await getDiagnosticView(learner, { duration: 30, subject: "math" })).toBeNull();
  expect(new Set(calls)).toEqual(new Set(["GET /rest/v1/outclass_diagnostic_sessions"]));
});
