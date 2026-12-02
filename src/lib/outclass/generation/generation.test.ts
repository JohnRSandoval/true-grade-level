import { createClient } from "@supabase/supabase-js";
import { zodTextFormat } from "openai/helpers/zod";
import { describe, expect, it, vi } from "vitest";
import type { LessonRunRow } from "../lessons/database";
import { showLessonRun, submitLessonRun } from "../lessons/service";
import type { Database, OutclassItem, OutclassSkillNode } from "../types";
import { seededLesson } from "./fallback";
import { getValidatedGeneration } from "./provider";
import { generateLesson, generateQuestion, questionDifficultyBand } from "./service";
import {
  isUsableGeneratedQuestion, lessonSchema, lessonSchemaForWidget, questionBatchSchema, questionRequestSchema, widgetTypes,
  type Question,
} from "./schemas";

vi.mock("server-only", () => ({}));

const source: OutclassSkillNode = {
  id: "c1d24059-057a-4cc7-9e64-3c3aa9938a01", subject_id: "math", slug: "math-ratios",
  title: "Use ratios", tier: "middle_school", grade_equivalent: 7, irt_difficulty: -1.5, prerequisite_ids: [],
};

const target: OutclassSkillNode = {
  id: "c1d24059-057a-4cc7-9e64-3c3aa9938a02", subject_id: "arts", slug: "arts-color-mixture",
  title: "Mix paint", tier: "middle_school", grade_equivalent: 7, irt_difficulty: -1.5, prerequisite_ids: [],
};

const learner = "c1d24059-057a-4cc7-9e64-3c3aa9938a03";
const concept = "Keep the pigment ratio fixed as the volume changes.";
const anchor: Question = {
  prompt: "A recipe uses two cups of water per cup of rice. How many cups of water go with three cups of rice?",
  options: ["6", "3", "2", "5"], correctIndex: 0,
  explanation: "Multiply each part by three to preserve the ratio.", estimatedSeconds: 35,
  transferHook: "Can the same ratio describe a larger batch?",
};
const practice: Question = {
  prompt: "Double a mixture of two parts blue paint to one part white. How much white paint is needed?",
  options: ["2 parts", "1 part", "3 parts", "4 parts"], correctIndex: 0,
  explanation: "Double both quantities to preserve the shade.", estimatedSeconds: 35,
  transferHook: "Scale up a new batch of paint without changing its shade.",
};
const brokenSystem: Question = {
  ...anchor,
  prompt: "Solve the system: 2x + y = 7 and x - y = 1.",
  options: ["x=3, y=1", "x=2, y=3", "x=4, y=-1", "x=1, y=5"],
  correctIndex: 0,
};
const fixedSystem: Question = { ...brokenSystem, options: ["x=8/3, y=5/3", ...brokenSystem.options.slice(1)] };

function seededItem(id: string, node: OutclassSkillNode, payload_json: Question): OutclassItem {
  return {
    id, skill_node_id: node.id, source_strength_node_id: null, item_type: "mcq",
    difficulty: node.irt_difficulty, payload_json, generation_key: "starter:" + node.slug,
    is_ai_generated: false, flag_count: 0, created_at: "2026-12-01T00:00:00Z",
    disabled_at: null, disabled_event_id: null, is_selectable: true,
  };
}

function testBank(initialRun?: LessonRunRow) {
  const rows = [
    seededItem("c1d24059-057a-4cc7-9e64-3c3aa9938a04", source, anchor),
    seededItem("c1d24059-057a-4cc7-9e64-3c3aa9938a05", target, practice),
  ];
  let run = initialRun;
  const leases = new Set<string>();
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const path = url.pathname.split("/").at(-1);
    const filters = Object.fromEntries(url.searchParams);
    const equals = (key: string) => filters[key]?.slice(3);

    switch (path) {
      case "outclass_skill_nodes":
        return Response.json([source, target].filter(node => node.id === equals("id")));
      case "outclass_user_skill_states":
        return Response.json(equals("user_id") === learner ? [{ status: "mastered" }] : []);
      case "outclass_transfer_edges":
        return Response.json([{ bridge_concept: concept }]);
      case "outclass_profiles":
        return Response.json(equals("user_id") === learner ? [{ xp: 24 }] : []);
      case "outclass_lesson_runs": {
        if (!run || Object.entries(filters).some(([key, value]) =>
          value.startsWith("eq.") && value.slice(3) !== String(run?.[key as keyof LessonRunRow]))) {
          return Response.json([]);
        }
        if (init?.method === "PATCH") {
          run = { ...run, ...JSON.parse(String(init.body)) };
          return Response.json(run);
        }
        return Response.json([run]);
      }
      case "outclass_claim_generation": {
        const key = JSON.parse(String(init?.body)).request_key;
        const available = !leases.has(key);
        leases.add(key);
        return Response.json(available);
      }
      case "outclass_release_generation":
        leases.delete(JSON.parse(String(init?.body)).request_key);
        return new Response(null, { status: 204 });
      case "outclass_store_lesson_item": {
        const args = JSON.parse(String(init?.body));
        const existing = rows.find(row => row.source_strength_node_id === args.source_node
          && row.skill_node_id === args.target_node && row.item_type === args.lesson_widget
          && JSON.stringify(row.payload_json) === JSON.stringify(args.lesson_payload));
        if (existing) return Response.json(existing.is_selectable ? existing.id : null);
        const id = "lesson-" + rows.length;
        rows.push({
          id, source_strength_node_id: args.source_node, skill_node_id: args.target_node, item_type: args.lesson_widget,
          payload_json: args.lesson_payload, is_ai_generated: args.ai_generated, flag_count: 0,
          difficulty: target.irt_difficulty, generation_key: id, created_at: "2026-12-01T00:00:00Z",
          disabled_at: null, disabled_event_id: null, is_selectable: true,
        });
        return Response.json(id);
      }
      case "outclass_item_bank": {
        if (init?.method === "POST") {
          const payload = JSON.parse(String(init.body));
          const values = Array.isArray(payload) ? payload : [payload];
          const inserted = values.filter(item => !rows.some(row => row.generation_key === item.generation_key))
            .map(item => ({ ...item, flag_count: 0, is_selectable: true, id: "generated-" + rows.length + "-" + item.generation_key }));
          rows.push(...inserted);
          return Response.json(Array.isArray(payload) ? inserted : inserted[0], { status: 201 });
        }
        return Response.json(rows.filter(row =>
          (!equals("source_strength_node_id") || row.source_strength_node_id === equals("source_strength_node_id"))
          && (!equals("skill_node_id") || row.skill_node_id === equals("skill_node_id"))
          && (!equals("item_type") || row.item_type === equals("item_type"))
          && (!equals("difficulty") || row.difficulty === Number(equals("difficulty")))
          && (!equals("is_ai_generated") || row.is_ai_generated === (equals("is_ai_generated") === "true"))
          && (!equals("is_selectable") || row.is_selectable === (equals("is_selectable") === "true"))
        ));
      }
      default:
        throw new Error("Unexpected data request: " + path);
    }
  });
  const db = createClient<Database>("https://outclass.test", "test-key", {
    global: { fetch },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return { db, rows };
}

describe("strength-to-gap generation", () => {
  it("skips a bad cached linear-system anchor and retries the generated lesson", async () => {
    const { db, rows } = testBank();
    const widget = "visual_bridge";
    const template = seededLesson(source, target, anchor, practice, concept, widget)!;
    const badLesson = { ...template, anchor: brokenSystem };
    const goodLesson = { ...template, anchor: fixedSystem };
    rows.push({
      ...rows[1], id: "cached-bad-system", item_type: widget, source_strength_node_id: source.id,
      is_ai_generated: true, payload_json: badLesson,
    });
    const provider = vi.fn().mockResolvedValueOnce(badLesson).mockResolvedValueOnce(goodLesson);
    const result = await generateLesson(db, learner, {
      source_strength_node_id: source.id, target_gap_node_id: target.id, user_grade: null, preferred_widget: widget,
    }, provider);
    expect(result).toMatchObject({ source: "generated", lesson: { anchor: fixedSystem } });
    expect(provider).toHaveBeenCalledTimes(2);
    expect(rows.filter(row => row.is_ai_generated)).toHaveLength(2);
  });

  it("replaces an unnumbered transfer on resume and refreshes choices before grading", async () => {
    const widget = "visual_bridge";
    const lesson = seededLesson(source, target, anchor, practice, concept, widget)!;
    lesson.transfer[0] = {
      prompt: "Explain why these colors match.",
      expectedResponse: "Match the proportions.",
      hints: ["Compare the ratios.", "Check both colors."],
    };
    const timestamp = "2026-12-01T00:00:00Z";
    const run: LessonRunRow = {
      id: "c1d24059-057a-4cc7-9e64-3c3aa9938a06", user_id: learner, widget,
      source_node_id: source.id, target_node_id: target.id, bank_item_id: null,
      payload_json: lesson, stage: 3, version: 4, state_json: {},
      created_at: timestamp, updated_at: timestamp, completed_at: null,
    };
    const { db } = testBank(run);
    const route = { widget, sourceId: source.id, targetId: target.id } as const;
    const stale = await submitLessonRun(db, learner, route, run.id, 4, { kind: "choice", index: 1 });
    expect(stale).toMatchObject({ stale: true, run: { stage: 3, version: 5, state_json: {} } });
    const view = await showLessonRun(db, learner, stale.run);
    expect(view).toMatchObject({
      stage: 3, version: 5, xp: 24,
      step: { kind: "transfer", index: 1, choice: { prompt: practice.prompt, options: practice.options } },
    });
    const result = await submitLessonRun(db, learner, route, run.id, 5, { kind: "choice", index: practice.correctIndex });
    expect(result).toMatchObject({
      stale: false, run: { stage: 4, version: 6, state_json: { transfer_results: [true] } },
    });
  });

  it.each(widgetTypes)("validates, persists, and reuses a %s lesson", async widget => {
    const { db, rows } = testBank();
    const lesson = seededLesson(source, target, anchor, practice, concept, widget)!;
    const malformed = { ...lesson, transfer: [
      { ...lesson.transfer[0], prompt: "Apply the skill to a new example." },
      widget === "studio_critique" ? { ...lesson.transfer[1], prompt: "Apply the skill to a new example." } : lesson.transfer[1],
    ] };
    const provider = vi.fn().mockResolvedValueOnce(malformed).mockResolvedValueOnce(JSON.stringify(lesson));
    const request = {
      source_strength_node_id: source.id, target_gap_node_id: target.id,
      user_grade: 8, preferred_widget: widget,
    };
    const generated = await generateLesson(db, learner, request, provider);
    const repeated = await generateLesson(db, learner, { ...request, user_grade: null }, provider);
    expect(lessonSchema.parse(generated.lesson).bridge.widget.kind).toBe(widget);
    expect(generated.source).toBe("generated");
    expect(repeated).toMatchObject({ source: "cache", id: generated.id, lesson: generated.lesson });
    expect(provider).toHaveBeenCalledTimes(2);
    expect(rows.filter(row => row.is_ai_generated)).toHaveLength(1);
  });

  it.each(widgetTypes)("uses the seeded %s lesson if OpenAI errors", async widget => {
    const { db } = testBank();
    const provider = vi.fn().mockRejectedValue(new Error("timeout"));
    const request = {
      source_strength_node_id: source.id, target_gap_node_id: target.id,
      user_grade: null, preferred_widget: widget,
    };
    const lesson = await generateLesson(db, learner, request, provider);
    expect(lesson.source).toBe("fallback");
    expect(lesson.id).toBeTruthy();
    expect(lessonSchema.parse(lesson.lesson).bridge.widget.kind).toBe(widget);
    expect(lesson.lesson.transfer).toHaveLength(2);
    expect(await generateLesson(db, learner, request, provider)).toEqual(lesson);
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it("skips a reported cached lesson and keeps an immutable item ID for new content", async () => {
    const { db, rows } = testBank();
    const widget = "visual_bridge";
    const first = seededLesson(source, target, anchor, practice, concept, widget)!;
    const replacement = { ...first, anchor: { ...first.anchor, prompt: "How much water goes with three cups of rice?" } };
    const provider = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(replacement);
    const request = { source_strength_node_id: source.id, target_gap_node_id: target.id, user_grade: null, preferred_widget: widget } as const;
    const old = await generateLesson(db, learner, request, provider);
    rows.find(row => row.id === old.id)!.is_selectable = false;
    const next = await generateLesson(db, learner, request, provider);
    expect(next.id).not.toBe(old.id);
    expect(next.lesson.anchor.prompt).toBe(replacement.anchor.prompt);
    expect(await generateLesson(db, learner, request, null)).toMatchObject({ id: next.id, source: "cache" });
  });

  it("rejects unmastered source nodes", async () => {
    const { db } = testBank();
    await expect(generateLesson(db, "different-learner", {
      preferred_widget: "visual_bridge", user_grade: 8,
      source_strength_node_id: source.id, target_gap_node_id: target.id,
    }, null)).rejects.toMatchObject({ status: 403 });
  });
});

describe("diagnostic question generation", () => {
  it("accepts only a unique, correctly keyed solution to a recognized linear system", () => {
    expect(isUsableGeneratedQuestion(brokenSystem)).toBe(false);
    expect(isUsableGeneratedQuestion(fixedSystem)).toBe(true);
    expect(isUsableGeneratedQuestion({ ...fixedSystem, correctIndex: 1 })).toBe(false);
    expect(isUsableGeneratedQuestion({
      ...fixedSystem, options: [...fixedSystem.options.slice(0, 3), "(16/6, 10/6)"],
    })).toBe(false);
    expect(isUsableGeneratedQuestion({
      ...fixedSystem,
      prompt: "Solve the system of linear equations: x + y = 1; x − y = 0.",
      options: ["(0.5, 0.5)", "(1, 0)", "(0, 1)", "x=1/0, y=0"],
    })).toBe(true);
  });

  it("rounds difficulty ties consistently with the SQL seed", () => {
    expect(questionDifficultyBand(-0.25)).toBe(-0.5);
    expect(questionDifficultyBand(0.25)).toBe(0.5);
  });

  it("fills a difficulty band once and returns later requests without grading fields", async () => {
    const { db, rows } = testBank();
    const provider = vi.fn().mockResolvedValue({ items: [
      { ...anchor, prompt: "Scale a ratio by three." }, { ...anchor, prompt: "Scale a ratio by two." },
    ] });
    const request = questionRequestSchema.parse({
      subject_id: "math", skill_node_id: source.id, target_difficulty: -1.48,
    });
    const first = await generateQuestion(db, request, provider);
    expect(first.source).toBe("generated");
    expect(first.question).not.toHaveProperty("correctIndex");
    expect(first.question).not.toHaveProperty("explanation");
    expect(rows.filter(row => row.skill_node_id === source.id)).toHaveLength(3);
    expect((await generateQuestion(db, request, provider)).source).toBe("cache");
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it("returns an unexcluded seed at the nearest difficulty if the provider is absent", async () => {
    const { db } = testBank();
    const request = questionRequestSchema.parse({
      subject_id: "math", skill_node_id: source.id, target_difficulty: 1,
    });
    const fallback = await generateQuestion(db, request, null);
    expect(fallback.source).toBe("fallback");
    expect(fallback.difficulty).toBe(-1.5);
    await expect(generateQuestion(db, { ...request, exclude_item_ids: [fallback.id] }, null))
      .rejects.toMatchObject({ status: 404 });
  });

  it("skips a disabled seed and keeps an eligible alternative", async () => {
    const { db, rows } = testBank();
    const other = { ...rows[0], id: "other-seed", flag_count: 2, difficulty: -2 };
    rows.push(other);
    rows[0].is_selectable = false;
    const request = questionRequestSchema.parse({
      subject_id: "math", skill_node_id: source.id, target_difficulty: -1.5,
    });
    expect(await generateQuestion(db, request, null)).toMatchObject({ id: other.id, source: "fallback" });
  });

  it("converts both output schemas to strict JSON Schema and stops after one malformed retry", async () => {
    expect(zodTextFormat(questionBatchSchema, "questions").strict).toBe(true);
    for (const widget of widgetTypes) {
      expect(zodTextFormat(lessonSchemaForWidget(widget), "lesson").strict).toBe(true);
    }
    const provider = vi.fn().mockResolvedValue("{}");
    expect(await getValidatedGeneration(provider, questionBatchSchema, "questions", {}, () => true)).toBeNull();
    expect(provider).toHaveBeenCalledTimes(2);
  });
});
