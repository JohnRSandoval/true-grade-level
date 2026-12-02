import { createClient } from "@supabase/supabase-js";
import { zodTextFormat } from "openai/helpers/zod";
import { describe, expect, it, vi } from "vitest";
import type { Database, OutclassItem, OutclassSkillNode } from "../types";
import { seededLesson } from "./fallback";
import { getValidatedGeneration } from "./provider";
import { generateLesson, generateQuestion, questionDifficultyBand } from "./service";
import { lessonSchema, lessonSchemaForWidget, questionBatchSchema, questionRequestSchema, widgetTypes, type Question } from "./schemas";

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

function seededItem(id: string, node: OutclassSkillNode, payload_json: Question): OutclassItem {
  return {
    id, skill_node_id: node.id, source_strength_node_id: null, item_type: "mcq",
    difficulty: node.irt_difficulty, payload_json, generation_key: "starter:" + node.slug,
    is_ai_generated: false, created_at: "2026-12-01T00:00:00Z",
  };
}

function testBank() {
  const rows = [
    seededItem("c1d24059-057a-4cc7-9e64-3c3aa9938a04", source, anchor),
    seededItem("c1d24059-057a-4cc7-9e64-3c3aa9938a05", target, practice),
  ];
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
      case "outclass_claim_generation": {
        const key = JSON.parse(String(init?.body)).request_key;
        const available = !leases.has(key);
        leases.add(key);
        return Response.json(available);
      }
      case "outclass_release_generation":
        leases.delete(JSON.parse(String(init?.body)).request_key);
        return new Response(null, { status: 204 });
      case "outclass_item_bank": {
        if (init?.method === "POST") {
          const payload = JSON.parse(String(init.body));
          const values = Array.isArray(payload) ? payload : [payload];
          const inserted = values.map(item => ({ ...item, id: "generated-" + rows.length + "-" + item.generation_key }));
          rows.push(...inserted);
          return Response.json(Array.isArray(payload) ? inserted : inserted[0], { status: 201 });
        }
        return Response.json(rows.filter(row =>
          (!equals("generation_key") || row.generation_key === equals("generation_key"))
          && (!equals("skill_node_id") || row.skill_node_id === equals("skill_node_id"))
          && (!equals("item_type") || row.item_type === equals("item_type"))
          && (!equals("difficulty") || row.difficulty === Number(equals("difficulty")))
          && (equals("is_ai_generated") !== "false" || !row.is_ai_generated)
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
  it.each(widgetTypes)("validates, persists, and reuses a %s lesson", async widget => {
    const { db, rows } = testBank();
    const lesson = seededLesson(source, target, anchor, practice, concept, widget);
    const generatedPayload = lesson.bridge.widget.kind === "code_sandbox" ? {
      ...lesson,
      bridge: { ...lesson.bridge, widget: {
        ...lesson.bridge.widget,
        starterCode: "result = ___",
        instructions: "Double input to scale the number of outcomes.",
        testCases: [
          { input: 1, expectedOutput: 2 },
          { input: 2, expectedOutput: 4 },
          { input: 3, expectedOutput: 6 },
        ],
      } },
    } : lesson;
    const provider = vi.fn().mockResolvedValueOnce("{ malformed").mockResolvedValueOnce(JSON.stringify(generatedPayload));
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
    expect(lessonSchema.parse(lesson.lesson).bridge.widget.kind).toBe(widget);
    expect(lesson.lesson.transfer).toHaveLength(2);
    expect(await generateLesson(db, learner, request, provider)).toEqual(lesson);
    expect(provider).toHaveBeenCalledTimes(1);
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
