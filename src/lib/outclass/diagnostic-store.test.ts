import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterEach, expect, it, vi } from "vitest";
import { DIAGNOSTIC_LEASE_MS } from "./adaptive";
import { createOutclassAdminClient } from "./admin";
import type { DiagnosticView } from "./diagnostic-contract";
import { getDiagnosticView, performDiagnosticAction } from "./diagnostic-store";
import type { Database, OutclassDiagnosticSession, OutclassItem } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("./admin", () => ({ createOutclassAdminClient: vi.fn() }));
vi.mock("./subject-store", () => ({ getOutclassSubjects: () => [{ id: "math", title: "Math" }] }));

afterEach(() => { vi.restoreAllMocks(); });

function diagnosticFixture() {
  const learner = randomUUID();
  const base = { subject_id: "math", tier: "middle_school", irt_difficulty: -1 };
  const equations = { ...base, id: randomUUID(), grade_equivalent: 7.5, slug: "math-equations", title: "Solve equations", prerequisite_ids: [] };
  const graphs = { ...base, id: randomUUID(), grade_equivalent: 8, slug: "math-linear-graphs", title: "Graph a line", prerequisite_ids: [equations.id] };
  const nodes = [equations, graphs];
  const bank: OutclassItem[] = [];
  const complete = vi.fn();
  let session: OutclassDiagnosticSession | undefined;
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    const match = (key: string, id: string) => !url.searchParams.has(key) || url.searchParams.get(key) === "eq." + id;
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    switch (url.pathname.split("/").at(-1)) {
      case "outclass_profiles":
        return Response.json([{ current_grade: 8, focus_subjects: ["math"], learning_velocity: 1 }]);
      case "outclass_user_skill_states":
        return Response.json([]);
      case "outclass_skill_nodes":
        return Response.json(nodes);
      case "outclass_item_bank": {
        if (init?.method === "POST") {
          const inserted = { ...body, id: randomUUID(), is_selectable: true };
          bank.push(inserted);
          return Response.json([inserted]);
        }
        const id = url.searchParams.get("id");
        const rows = bank.filter(row => (id?.startsWith("in.") ? id.includes(row.id) : match("id", row.id))
          && match("is_selectable", String(row.is_selectable)) && match("generation_key", row.generation_key ?? ""));
        return Response.json(rows.map(row => ({ ...row, node: nodes.find(node => node.id === row.skill_node_id) })));
      }
      case "outclass_diagnostic_sessions":
        if (init?.method === "POST") {
          session = { ...body, id: randomUUID(), runner_revision: 0, responses_json: [], status: "in_progress" };
          return Response.json(session);
        }
        if (!session || !match("user_id", session.user_id) || !match("runner_revision", String(session.runner_revision))) {
          return Response.json([]);
        }
        if (init?.method === "PATCH") session = { ...session, ...body };
        return Response.json([session]);
      case "outclass_complete_diagnostic":
        complete(body);
        session = { ...session, runner_state: body.final_state, subject_scores_json: body.final_scores, status: "completed",
          runner_revision: body.expected_revision + 1, responses_json: body.final_responses } as OutclassDiagnosticSession;
        return Response.json(true);
      default:
        throw new Error("Unexpected request " + url.pathname);
    }
  };
  const db = createClient<Database>("https://outclass.test", "test-key", {
    global: { fetch }, auth: { autoRefreshToken: false, persistSession: false },
  });
  vi.mocked(createOutclassAdminClient).mockReturnValue(db);
  const submit = (view: DiagnosticView, right: boolean) => {
    const question = view.question!;
    const payload = bank.find(item => item.id === question.id)!.payload_json;
    const correct = (payload.options as string[])[Number(payload.correctIndex)];
    const choice = question.options.indexOf(correct);
    return performDiagnosticAction(learner, { action: "answer", itemId: question.id, revision: view.revision,
      sessionId: view.id, choice: right ? choice : (choice + 1) % 4 });
  };

  const send = (view: DiagnosticView, action: "tick" | "pause" | "resume" | "back") =>
    performDiagnosticAction(learner, { action, sessionId: view.id, revision: view.revision });
  return { learner, bank, nodes, graphs, equations, submit, send, complete, state: () => session!.runner_state };
}

it("persists a reversible, server-graded prerequisite path and commits its evidence once", async () => {
  const { learner, bank, graphs, equations, submit, complete, state } = diagnosticFixture();
  const first = await performDiagnosticAction(learner, { action: "start", duration: 10 });
  expect(bank[0].skill_node_id).toBe(graphs.id);
  expect(first.question).not.toHaveProperty("correctIndex");
  expect(first.result).toBeNull();
  const second = await submit(first, false);
  expect(bank[1].skill_node_id).toBe(equations.id);
  expect((await submit(first, true)).question).toEqual(second.question);
  // A moderator retires the question after assignment. Its learner can still go Back.
  bank[0].is_selectable = false;
  const back = await performDiagnosticAction(learner, { action: "back", sessionId: second.id, revision: second.revision });
  expect(back.question).toEqual(first.question);
  const recheck = await submit(back, false);
  const transfer = await submit(recheck, true);
  expect(transfer.question?.prompt).not.toBe(recheck.question?.prompt);
  state().clock = { elapsedMs: 720_000, activeSinceMs: Date.now() };
  const final = await submit(transfer, true);
  expect(final.completed).toBe(true);
  expect(final.elapsedMs).toBeGreaterThanOrEqual(720_000);
  expect(final.running).toBe(false);
  expect(final.result?.scores.math).toMatchObject({
    answered_count: 3, correct_count: 2, sampled_skills: 2, sampled_strands: 2, available_strands: 2,
  });
  expect(complete.mock.calls[0][0].skill_results).toMatchObject([
    { skill_node_id: graphs.id, status: "gap" }, { skill_node_id: equations.id, status: "mastered" },
  ]);
  expect(final.result?.nextSteps).toEqual([{
    id: graphs.id, subject: "math", title: graphs.title, slug: graphs.slug, kind: "practice", graph: true,
    game: { title: "Power the glow rink", rounds: 3 },
  }]);
  expect(JSON.stringify(final)).not.toMatch(/probability|skillEvidence|correctIndex|missed|prompt|choice/);
  expect(await getDiagnosticView(randomUUID(), { id: final.id })).toBeNull();
  expect((await getDiagnosticView(learner, { id: final.id }))?.result).toEqual(final.result);
  expect((await submit(transfer, false)).result).toEqual(final.result);
  expect(complete).toHaveBeenCalledTimes(1);
});

it("never recommends skips and leaves older results readable without valid skill evidence", async () => {
  const { learner, state, graphs } = diagnosticFixture();
  let view = await performDiagnosticAction(learner, { action: "start", duration: 10 });
  for (let i = 0; i < 3 && view.question; i++) {
    view = await performDiagnosticAction(learner, { action: "answer", choice: null, itemId: view.question.id,
      sessionId: view.id, revision: view.revision });
  }
  expect(view.completed).toBe(true);
  expect(view.result?.scores.math.answered_count).toBe(0);
  expect(view.result?.nextSteps).toBeUndefined();
  for (const skillEvidence of [undefined, [{ id: "invalid" }], [{ id: graphs.id, status: "gap", missed: ["private"] }]]) {
    state().skillEvidence = skillEvidence;
    const restored = await getDiagnosticView(learner, { id: view.id });
    expect(restored?.result).toEqual(view.result);
  }
});

it.each(([10, 15, 30, 60] as const).flatMap(duration =>
  [undefined, "math" as const].map(subject => ({ duration, subject }))))(
  "keeps the $duration-minute assessment open across its estimate ($subject)", async ({ duration, subject }) => {
    const { learner, state, submit, send, complete } = diagnosticFixture();
    let now = Date.now();
    vi.spyOn(Date, "now").mockImplementation(() => now);
    const first = await performDiagnosticAction(learner, { action: "start", duration, subject });
    const estimate = duration * 60_000;
    expect(first.elapsedMs).toBe(0);
    state().clock = { elapsedMs: estimate - 2000, activeSinceMs: now };
    now += 2000;
    const tick = await send(first, "tick");
    expect(tick).toMatchObject({ elapsedMs: estimate, remainingMs: 0, running: true, completed: false });
    expect(tick.question).toEqual(first.question);
    now += 6000;
    const next = await submit(tick, false);
    expect(next).toMatchObject({ elapsedMs: estimate + 6000, counts: { math: 1 }, running: true });
    expect(next.budget).toEqual(first.budget);
    const back = await send(next, "back");
    expect(back.question).toEqual(first.question);
    expect(back.elapsedMs).toBe(next.elapsedMs);
    const skipped = await performDiagnosticAction(learner, { action: "answer", choice: null, itemId: back.question!.id,
      sessionId: back.id, revision: back.revision });
    expect(skipped.counts.math).toBe(1);
    now += 3000;
    const paused = await send(skipped, "pause");
    expect(paused).toMatchObject({ running: false, elapsedMs: estimate + 9000 });
    now += 86_400_000;
    expect(await getDiagnosticView(learner, { duration, subject })).toEqual(paused);
    const resumed = await send(paused, "resume");
    expect(resumed.question).toEqual(skipped.question);
    expect(resumed).toMatchObject({ running: true, elapsedMs: paused.elapsedMs, completed: false });
    now += 120_000;
    const idle = await send(resumed, "tick");
    expect(idle).toMatchObject({ running: false, elapsedMs: paused.elapsedMs + DIAGNOSTIC_LEASE_MS, completed: false });
    expect(complete).not.toHaveBeenCalled();
  },
);

it("allows immediate resume of a legacy break at the former time limit", async () => {
  const { learner, state, send, complete } = diagnosticFixture();
  const now = Date.now();
  vi.spyOn(Date, "now").mockReturnValue(now);
  const first = await performDiagnosticAction(learner, { action: "start", duration: 60 });
  state().clock = { elapsedMs: 3_600_000, activeSinceMs: null };
  state().breakUntilMs = now + 60_000;
  const paused = await getDiagnosticView(learner, { id: first.id });
  expect(paused).toMatchObject({ running: false, breakRemainingMs: 0 });
  const resumed = await send(paused!, "resume");
  expect(resumed).toMatchObject({ running: true, elapsedMs: 3_600_000, breakRemainingMs: null, question: first.question });
  expect(complete).not.toHaveBeenCalled();
});

it.each([undefined, "math"] as const)("only widens the bank for an explicit subject (%s)", async subject => {
  const { learner, bank, nodes, equations, submit } = diagnosticFixture();
  const median = { ...equations, id: randomUUID(), grade_equivalent: 6, slug: "math-median", title: "Find the median" };
  nodes.push(median);
  let view = await performDiagnosticAction(learner, { action: "start", duration: 30, subject });
  for (let i = 0; i < 4; i++) {
    expect(bank.find(item => item.id === view.question!.id)?.skill_node_id).not.toBe(median.id);
    view = await submit(view, true);
  }
  const probe = bank.find(item => item.id === view.question!.id);
  expect(probe).toBeDefined();
  expect(probe?.skill_node_id === median.id).toBe(subject === "math");
  expect((await getDiagnosticView(learner, { id: view.id }))?.question).toEqual(view.question);
});
