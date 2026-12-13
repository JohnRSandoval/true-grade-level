import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { diagnosticExhibit } from "@/lib/outclass/diagnostic-bank";
import { sprintBaselineResponses } from "@/lib/outclass/sprint-import-preview";
import { starterSubjects } from "@/lib/outclass/subjects";
import type { Database, OutclassItem } from "@/lib/outclass/types";
import { sprintAttemptSchema, type SprintAttempt } from "./contract";
import { continueSprint, startSprint } from "./service";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/outclass/admin", () => ({ createOutclassAdminClient: vi.fn() }));

// For short checks, deliberately give the sprint only one skill per subject.
// Longer checks use the full curriculum and real starter items.
it.each([
  { mode: "quick", grade: 0, core: 12, max: 18 },
  { mode: "quick", grade: 18, core: 12, max: 18 },
  { mode: "focused", grade: 9, core: 6, max: 10 },
  { mode: "detailed", grade: 9, core: 36, max: 48 },
] as const)("completes $mode from grade $grade with distinct, stored text-only questions", async ({ grade, mode, core, max }) => {
  const curriculum = readFileSync("supabase/seed_outclass.sql", "utf8");
  const questions = readFileSync("supabase/seed_outclass_items.sql", "utf8").split("\n");
  const nodes = starterSubjects.flatMap(({ id: subject_id }) => {
    const lines = curriculum.split("\n").filter(row => row.trim().startsWith("('" + subject_id + "', '" + subject_id + "-"));
    const selected = mode === "quick" ? [lines.find(row => row.includes(grade === 0 ? "'elementary', 0," : "'college', 18,"))!] : lines;
    return selected.map(line => {
      const [, slug, title, tier] = [...line.matchAll(/'((?:[^']|'')*)'/g)].map(match => match[1]);
      const [, level, difficulty] = line.match(/', ([.\d]+), ([.\d-]+), '/)!;
      return { subject_id, slug, title, tier, id: randomUUID(), grade_equivalent: Number(level),
        irt_difficulty: Number(difficulty), prerequisite_ids: [] };
    });
  });
  const rows: Pick<OutclassItem, "id" | "skill_node_id" | "generation_key" | "difficulty" | "payload_json" | "is_selectable">[] =
    nodes.map(node => {
      const line = questions.find(row => row.trim().startsWith("('" + node.slug + "',"))!;
      const [, prompt, answer, a, b, c, explanation] = [...line.matchAll(/'((?:[^']|'')*)'/g)]
        .map(match => match[1].replaceAll("''", "'"));
      return { id: randomUUID(), skill_node_id: node.id, generation_key: "starter:" + node.slug, is_selectable: true,
        difficulty: node.irt_difficulty, payload_json: { prompt, options: [answer, a, b, c], correctIndex: 0, explanation,
          estimatedSeconds: 30, transferHook: "Try another example." } };
    });
  const disabledKey = "case-v1:" + nodes[0].slug + ":1";
  rows.push({ ...rows[0], id: randomUUID(), payload_json: {}, generation_key: disabledKey, is_selectable: false });
  let attempt: SprintAttempt;
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    switch (url.pathname.split("/").at(-1)) {
      case "outclass_subjects":
        return Response.json(starterSubjects);
      case "outclass_skill_nodes":
        return Response.json(nodes.filter(n => url.searchParams.get("subject_id") === "eq." + n.subject_id));
      case "outclass_item_bank":
        if (init?.method === "POST") {
          const row = { ...body, id: randomUUID(), is_selectable: true };
          rows.push(row);
          return Response.json([row]);
        }
        return Response.json(rows.filter(row => url.searchParams.get("skill_node_id")?.includes(row.skill_node_id)));
      case "outclass_sprint_attempts":
        if (init?.method === "POST") {
          attempt = sprintAttemptSchema.parse(body);
          return Response.json(attempt);
        }
        if (init?.method === "PATCH") {
          attempt = sprintAttemptSchema.parse({ ...attempt, ...body });
          return Response.json([attempt]);
        }
        return Response.json([]);
      default:
        throw new Error("Unexpected request " + url.pathname);
    }
  };
  vi.mocked(createOutclassAdminClient).mockReturnValue(createClient<Database>("https://outclass.test", "test-key", {
    global: { fetch }, auth: { autoRefreshToken: false, persistSession: false },
  }));
  const now = new Date("2026-12-01T12:00:00Z");
  const first = await startSprint("a".repeat(64), { action: "start", grade, challengeToken: null, mode,
    subject: mode === "focused" ? "math" : undefined }, now);
  expect(first).toMatchObject({ coreTotal: core, total: max, mode });
  expect(first.question).not.toHaveProperty("strandId");
  const answer = () => {
    const question = attempt.state.question!;
    return continueSprint(attempt, { action: "answer", attemptId: attempt.id, revision: attempt.version, questionId: question.id,
      choice: question.grade <= (grade === 0 ? -1 : grade) ? question.correctIndex : (question.correctIndex + 1) % 4 }, now);
  };
  await answer();
  const back = await continueSprint(attempt!, { action: "back", attemptId: first.id, revision: 1 }, now);
  expect(back.progress.question).toEqual(first.question);
  for (let i = 0; i < max; i++) {
    // Cross three minutes before the follow-up round, and pause for an hour
    // on the first extra question. Neither delay should change the budget.
    if (grade === 0) now.setTime(now.getTime() + (i === 12 ? 3_600_000 : 20_000));
    const { progress } = await answer();
    expect(progress.total).toBe(max);
    expect(progress.canFinish).toBe(i >= core - 1 && i < max - 1);
    if (grade === 0 && i === 11) {
      expect(progress.elapsedSeconds).toBe(240);
      expect(progress.question).not.toBeNull();
    }
    expect(progress.completed).toBe(i === max - 1);
  }
  const result = attempt!.result_json!;
  expect(result.durationSeconds).toBe(grade === 0 ? 3940 : 0);
  expect(sprintBaselineResponses.parse(result.responses)).toHaveLength(max);
  expect(new Set(result.responses.map(answer => answer.item_id)).size).toBe(max);
  expect(result.responses.every(answer => answer.strandId)).toBe(true);
  if (mode !== "quick") {
    expect(Object.keys(result.subjects)).toHaveLength(mode === "focused" ? 1 : 6);
    expect(result.subjects.math.range).toHaveLength(2);
    for (const subject of Object.keys(result.subjects)) {
      const sampled = result.responses.filter(answer => answer.subject === subject);
      expect(sampled).toHaveLength(mode === "focused" ? 10 : 8);
      expect(new Set(sampled.map(answer => answer.prompt)).size).toBe(sampled.length);
    }
    return;
  }
  expect(result.correctCount).toBe(grade ? 18 : 0);
  for (const node of nodes) {
    const answers = result.responses.filter(response => response.skill_node_id === node.id);
    expect(new Set(answers.map(response => response.prompt)).size).toBe(3);
    for (const response of answers) {
      const row = rows.find(row => row.id === response.item_id)!;
      expect(row.is_selectable).toBe(true);
      expect(row.generation_key).not.toBe(disabledKey);
      expect(diagnosticExhibit(row.generation_key)).toBeUndefined();
      expect(row.payload_json.prompt).toEqual(response.prompt);
    }
  }
});
