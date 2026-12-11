import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { createOutclassAdminClient } from "./admin";
import type { DiagnosticView } from "./diagnostic-contract";
import { performDiagnosticAction } from "./diagnostic-store";
import type { Database, OutclassDiagnosticSession, OutclassItem } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("./admin", () => ({ createOutclassAdminClient: vi.fn() }));
vi.mock("./subject-store", () => ({ getOutclassSubjects: () => [{ id: "math", title: "Math" }] }));

it("persists a reversible, server-graded prerequisite path and commits its evidence once", async () => {
  const learner = randomUUID();
  const base = { subject_id: "math", tier: "middle_school", irt_difficulty: -1 };
  const equations = { ...base, id: randomUUID(), grade_equivalent: 7.5, slug: "math-equations", prerequisite_ids: [] };
  const graphs = { ...base, id: randomUUID(), grade_equivalent: 8, slug: "math-linear-graphs", prerequisite_ids: [equations.id] };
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

  const first = await performDiagnosticAction(learner, { action: "start", duration: 10 });
  expect(bank[0].skill_node_id).toBe(graphs.id);
  expect(first.question).not.toHaveProperty("correctIndex");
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
  const final = await submit(transfer, true);
  expect(final.completed).toBe(true);
  expect(final.result?.scores.math).toMatchObject({
    answered_count: 3, correct_count: 2, sampled_skills: 2, sampled_strands: 2, available_strands: 2,
  });
  expect(complete.mock.calls[0][0].skill_results).toMatchObject([
    { skill_node_id: graphs.id, status: "gap" }, { skill_node_id: equations.id, status: "mastered" },
  ]);
  expect((await submit(transfer, false)).result).toEqual(final.result);
  expect(complete).toHaveBeenCalledTimes(1);
});
