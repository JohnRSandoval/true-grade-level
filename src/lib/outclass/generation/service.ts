import { diagnosticExhibit } from "../diagnostic-bank";
import { learnerSkillStates } from "../skill-evidence";
import { createHash, randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, OutclassItem, OutclassSkillNode } from "../types";
import { formatGradeEquivalent } from "../grades";
import { bridgeConcept, seededLesson, seededTransfer } from "./fallback";
import { getValidatedGeneration, type GenerationProvider } from "./provider";
import {
  balancedLesson, balancedQuestion, isUsableGeneratedQuestion, isUsableLesson, isUsableQuestion, lessonSchema, lessonSchemaForWidget,
  publicQuestionSchema, questionBatchSchema, questionSchema,
  type Lesson, type LessonRequest, type Question, type QuestionRequest,
} from "./schemas";
import { seededVisual } from "./simulations";

type Db = SupabaseClient<Database>;
type QuestionRow = OutclassItem & { payload: Question };
type LessonResult = { id: string; lesson: Lesson; source: "cache" | "generated" | "fallback" };

export class GenerationError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function questionDifficultyBand(difficulty: number): number {
  return Math.sign(difficulty) * Math.round(Math.abs(difficulty) * 2) / 2 || 0;
}

async function skillNode(db: Db, id: string) {
  const { data, error } = await db.from("outclass_skill_nodes").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) throw new GenerationError(404, "Skill node not found.");
  return data;
}

function questionRows(rows: OutclassItem[]): QuestionRow[] {
  return rows.flatMap(row => {
    const parsed = questionSchema.safeParse(row.payload_json);
    return parsed.success && isUsableQuestion(parsed.data)
      ? [{ ...row, payload: parsed.data }] : [];
  });
}

async function bankQuestions(db: Db, node: string, { band, fallback, includeUnavailable }: {
  band?: number; fallback?: boolean; includeUnavailable?: boolean;
}) {
  let query = db.from("outclass_item_bank").select("*").eq("skill_node_id", node).eq("item_type", "mcq");
  if (band !== undefined) query = query.eq("difficulty", band);
  if (fallback) query = query.eq("is_ai_generated", false);
  if (!includeUnavailable) query = query.eq("is_selectable", true);

  const { data, error } = await query.order("id");
  if (error) throw error;
  // Anchor and transfer payloads have no figure slot. Cases that depend on
  // a chart stay in diagnostics and guided probes, where the figure travels
  // with the prompt. Keep the original authored example first for a lesson.
  const rows = questionRows(data);
  if (!fallback) return rows;
  return rows.filter(row => !diagnosticExhibit(row.generation_key)).sort((a, b) =>
    Number(!!b.generation_key?.startsWith("starter:")) - Number(!!a.generation_key?.startsWith("starter:")));
}

export async function replacementTransfer(db: Db, targetId: string, excludedPrompts: string[]) {
  const [target, rows] = await Promise.all([skillNode(db, targetId), bankQuestions(db, targetId, {})]);
  const questions = rows.sort((a, b) => Number(a.is_ai_generated) - Number(b.is_ai_generated)).map(row => row.payload);
  return seededTransfer(target.slug, excludedPrompts, questions, questions[0]?.mentalMathOnly);
}

async function runOnce<T>(db: Db, key: string, work: () => Promise<T | null>): Promise<T | null> {
  const token = randomUUID();
  const claim = await db.rpc("outclass_claim_generation", { request_key: key, request_token: token });
  if (claim.error) throw claim.error;
  if (!claim.data) return null;

  const result = await work();
  // Keep failed requests on cooldown to avoid hammering an unavailable provider.
  if (result !== null) {
    await db.rpc("outclass_release_generation", { request_key: key, request_token: token });
  }
  return result;
}

function presentQuestion(row: QuestionRow, source: "cache" | "generated" | "fallback") {
  const { prompt, options, transferHook, estimatedSeconds, mentalMathOnly } = row.payload;
  return {
    id: row.id,
    skill_node_id: row.skill_node_id,
    difficulty: row.difficulty,
    source,
    question: publicQuestionSchema.parse({
      prompt, options, transferHook, estimatedSeconds, ...(mentalMathOnly === true && { mentalMathOnly }),
    }),
  };
}

export async function generateQuestion(db: Db, request: QuestionRequest, provider: GenerationProvider | null) {
  const node = await skillNode(db, request.skill_node_id);
  if (node.subject_id !== request.subject_id) throw new GenerationError(400, "Subject does not match the skill node.");

  const band = questionDifficultyBand(request.target_difficulty);
  const unseen = (rows: QuestionRow[]) => rows.filter(row => row.is_selectable && !request.exclude_item_ids.includes(row.id) && balancedQuestion(row.payload));
  let available = unseen(await bankQuestions(db, node.id, { band }));
  if (available.length >= 3) return presentQuestion(available[0], "cache");

  if (provider) {
    const key = `question:${node.id}:${band}`;
    const generated = await runOnce(db, key, async () => {
      const bank = await bankQuestions(db, node.id, { band, includeUnavailable: true });
      const fresh = unseen(bank);
      if (fresh.length >= 3) return presentQuestion(fresh[0], "cache");

      const seenPrompts = new Set(bank.map(({ payload }) => payload.prompt.toLowerCase()));
      const needed = 3 - fresh.length;
      const output = await getValidatedGeneration(provider, questionBatchSchema, "outclass_questions", {
        task: `Create exactly ${needed} distinct multiple-choice questions for this skill.`,
        learnerVisibleHook: "Keep the transfer hook independent of the answer because it is shown before grading.",
        skill: describeSkill(node),
        difficulty: band,
        calibration: "Difficulty is an initial IRT estimate. -3 is introductory, 0 is typical for the skill, +3 is challenging.",
        excludePrompts: [...seenPrompts].slice(0, 36),
      }, ({ items }) => items.length === needed && items.every(balancedQuestion)
        && new Set(items.map(item => item.prompt.toLowerCase())).size === items.length
        && items.every(item => !seenPrompts.has(item.prompt.toLowerCase())));
      if (!output) return null;

      const rows = output.items.map(item => ({
        generation_key: key + ":" + createHash("sha256").update(item.prompt.toLowerCase()).digest("hex"),
        skill_node_id: node.id,
        difficulty: band,
        item_type: "mcq" as const,
        is_ai_generated: true,
        payload_json: item,
      }));
      const { data, error } = await db.from("outclass_item_bank")
        .upsert(rows, { onConflict: "generation_key", ignoreDuplicates: true }).select("*");
      if (error) throw error;

      const inserted = unseen(questionRows(data));
      if (inserted.length) return presentQuestion(inserted[0], "generated");
      const current = unseen(await bankQuestions(db, node.id, { band }));
      return current.length ? presentQuestion(current[0], "cache") : null;
    });
    if (generated) return generated;
    available = unseen(await bankQuestions(db, node.id, { band }));
  }

  if (available.length) return presentQuestion(available[0], available[0].is_ai_generated ? "cache" : "fallback");

  const fallback = unseen(await bankQuestions(db, node.id, { fallback: true }))
    .sort((first, second) => Math.abs(first.difficulty - band) - Math.abs(second.difficulty - band))[0];
  if (!fallback) throw new GenerationError(404, "No unseen question is available for this skill.");
  return presentQuestion(fallback, "fallback");
}

function describeSkill(node: OutclassSkillNode) {
  return {
    title: node.title,
    subject: node.subject_id,
    skill: node.slug,
    tier: node.tier,
    gradeEquivalent: node.grade_equivalent,
    gradeLabel: formatGradeEquivalent(node.grade_equivalent),
  };
}

async function cachedLesson(db: Db, source: string, target: string, widget: LessonRequest["preferred_widget"]): Promise<LessonResult | null> {
  const { data, error } = await db.from("outclass_item_bank").select("id,payload_json")
    .eq("source_strength_node_id", source).eq("skill_node_id", target).eq("item_type", widget)
    .eq("is_ai_generated", true).eq("is_selectable", true).order("created_at", { ascending: false }).order("id");
  if (error) throw error;
  for (const item of data) {
    const parsed = lessonSchema.safeParse(item.payload_json);
    if (parsed.success && isUsableLesson(parsed.data, widget) && balancedLesson(parsed.data)) {
      return { id: item.id, lesson: parsed.data, source: "cache" };
    }
  }
  return null;
}

export async function generateLesson(
  db: Db, learner: string, request: LessonRequest, provider: GenerationProvider | null,
): Promise<LessonResult> {
  const [source, target] = await Promise.all([
    skillNode(db, request.source_strength_node_id),
    skillNode(db, request.target_gap_node_id),
  ]);
  if (source.id === target.id) throw new GenerationError(400, "Choose two distinct skills.");

  const [state, edge] = await Promise.all([
    learnerSkillStates(db, learner, [source.id]),
    db.from("outclass_transfer_edges").select("bridge_concept").eq("source_node_id", source.id).eq("target_node_id", target.id).maybeSingle(),
  ]);
  if (state.error || edge.error) throw state.error || edge.error;
  if (state.data?.[0]?.status !== "mastered") throw new GenerationError(403, "The source skill must be mastered by this learner.");
  if (!edge.data && !target.prerequisite_ids.includes(source.id)) {
    throw new GenerationError(400, "These skills are not connected in the graph.");
  }

  const widget = request.preferred_widget;
  const concept = bridgeConcept(source, target, edge.data?.bridge_concept);
  const key = `lesson:${source.id}:${target.id}:${widget}`;
  const cache = () => cachedLesson(db, source.id, target.id, widget);
  const store = async (lesson: Lesson, aiGenerated: boolean) => {
    const { data, error } = await db.rpc("outclass_store_lesson_item", {
      source_node: source.id, target_node: target.id, lesson_widget: widget,
      lesson_payload: lesson, ai_generated: aiGenerated,
    });
    if (error) throw error;
    return data;
  };
  const existing = await cache();
  if (existing) return existing;

  if (provider) {
    const generated = await runOnce(db, key, async () => {
      const fresh = await cache();
      if (fresh) return fresh;

      const input = {
        task: "Create a three-stage lesson with an anchor check, an interactive bridge, and two distinct target challenges. Give two progressively specific hints per challenge.",
        style: "Keep each instruction, hint, or explanation to one short sentence. Use concrete, short examples.",
        source: describeSkill(source),
        target: describeSkill(target),
        bridge: concept,
        widget,
        transfer: widget === "studio_critique"
          ? "Use two open-response prompts that ask the learner to apply the skill in different examples."
          : "End each transfer prompt with four numbered choices, one per line from 1. through 4. Each choice must answer that same question in the same form. Independently verify that exactly one choice is correct. Start expectedResponse with the correct choice verbatim, followed by a newline and the explanation.",
        ...(widget === "code_sandbox" && {
          sandbox: "Choose a specific real-world micro-problem that applies the target skill. Use 1–4 descriptive camelCase variables and a descriptive resultName. Explain the setup and units in scenario. Each testCases entry has a scenario label, values in the same order as variables, and a numeric or boolean expectedOutput. Include at least three distinct cases with different outputs and a boundary case. Verify solutionExpression and buggyExpression against every case. The solution must reference every variable, and the buggy expression must model a plausible misconception that fails at least one test. For conditional probability, use counts of success and failure within the filtered group and compute success count divided by group size. Avoid generic trigger checks or hard-coded test answers. Expressions only: arithmetic, comparisons, boolean operators, or conditionals. No function calls, arrays, property access, assignments, loops, or randomness.",
        }),
        ...(widget === "visual_bridge" && {
          visual: "Choose an interactive model that exactly represents the target skill. pigment_mixer takes two named hex pigments and a 0–100 percentage slider. coordinate_plot models y = slope × x + fixed, y = 0.22(x – vertex)² + fixed, or area = width × fixed. system_flow models frequency over one second with amplitude fixed, acceleration = force / fixed mass, or completed throughput = min(arrival rate, fixed capacity). Set a meaningful target and place it on the slider. Use evidence_board only for skills without one of those models. Give one short evidence label per checkpoint in ascending slider order. Every checkpoint and initial value must be reachable on the slider grid, and each observation must describe the depicted result. Never reuse the anchor prompt or explanation in the widget.",
        }),
      };
      const expectedVisual = widget === "visual_bridge" ? seededVisual(target, concept, concept).visualType : null;
      const generatedLesson = await getValidatedGeneration(
        provider, lessonSchemaForWidget(widget), widget === "code_sandbox" ? "outclass_code_lesson" : "outclass_lesson", input,
        value => isUsableLesson(value, widget) && balancedLesson(value)
          && (!expectedVisual || expectedVisual === "evidence_board"
            || ("visualType" in value.bridge.widget && value.bridge.widget.visualType === expectedVisual)),
      );
      if (!generatedLesson) return null;
      const lesson = { ...generatedLesson, bridge: { ...generatedLesson.bridge, concept } };

      const id = await store(lesson, true);
      return id ? { id, lesson, source: "generated" } as const : null;
    });
    if (generated) return generated;
    const finished = await cache();
    if (finished) return finished;
  }

  const [anchor, targetQuestions] = await Promise.all([
    bankQuestions(db, source.id, { fallback: true }).then(rows => rows.map(row => row.payload).find(isUsableGeneratedQuestion)),
    bankQuestions(db, target.id, { fallback: true }).then(rows => rows.map(row => row.payload).filter(isUsableGeneratedQuestion)),
  ]);
  const [practice, ...alternatives] = targetQuestions;
  if (!anchor || !practice) throw new GenerationError(503, "A lesson is temporarily unavailable for these skills.");
  const lesson = seededLesson(source, target, anchor, practice, concept, widget, alternatives);
  if (!lesson || !isUsableLesson(lesson, widget)) {
    throw new GenerationError(503, "A lesson is temporarily unavailable for these skills.");
  }
  const id = await store(lesson, false);
  if (!id) throw new GenerationError(503, "A lesson is temporarily unavailable for these skills.");
  return { id, lesson, source: "fallback" };
}
