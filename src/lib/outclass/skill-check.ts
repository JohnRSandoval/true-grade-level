import "server-only";

import { choiceQuality } from "./choice-quality";
import { z } from "zod";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { recordOutclassProgress } from "./achievements";
import { caseFeedback } from "./case-feedback";
import { diagnosticExhibit } from "./diagnostic-bank";
import { skillCases, type SkillProbe } from "./skill-cases";
import { exhibitFor } from "./study-exhibits";
import { optionOrder, promptKey } from "./option-order";
import { placementOrder } from "./adaptive-order";
import { skillCheckCompanions } from "./skill-check-companions";
import { balancedQuestion, isUsableQuestion, questionSchema } from "./generation/schemas";
import { checkResultSchema, type CheckQuestion, type CheckResult, type WorkedSkillExample } from "./skill-check-contract";
import type { Database, OutclassSkillNode, OutclassSubjectId } from "./types";

export function checkDay() {
  return new Date().toISOString().slice(0, 10);
}

export function checkReceiptKey(nodeId: string, day: string) {
  return `verify:${nodeId}:${day}`;
}

function permute(learner: string, slug: string, prompt: string, options: readonly string[], correctIndex: number, mentalMathOnly?: boolean) {
  const seed = createHash("sha256").update(`${learner}:${slug}:${prompt}`).digest();
  const order = options.map((_, index) => index);
  for (let index = order.length - 1; index > 0; index--) {
    const other = seed[index] % (index + 1);
    [order[index], order[other]] = [order[other], order[index]];
  }
  return {
    question: { prompt, options: order.map(index => options[index]), mentalMathOnly } satisfies CheckQuestion,
    answer: order.indexOf(correctIndex), explanation: options[correctIndex],
  };
}

export async function getCheckItems(
  db: SupabaseClient<Database>, learner: string, nodeId: string, slug: string, day: string, assignedIds?: string[], legacy = false,
) {
  let query = db.from("outclass_item_bank").select("id,payload_json,generation_key,is_selectable")
    .eq("skill_node_id", nodeId).eq("item_type", "mcq");
  // The signed version fixes the shuffle for the lifetime of an assignment.
  const edition = assignedIds ? assignedIds[0] : legacy ? undefined : "check-v3";
  const bankIds = assignedIds?.filter(id => /^[0-9a-f]{8}-/i.test(id));
  if (bankIds?.length) query = query.in("id", bankIds);
  else if (legacy) query = query.eq("is_selectable", true);
  const { data, error } = await query.order("is_ai_generated").order("id").limit(16);
  if (error) throw error;

  // A persisted case may also exist locally. Retiring it must remove both
  // representations from new checks, without changing any issued selection.
  const blocked = new Set<string>();
  const eligible = assignedIds || legacy ? isUsableQuestion : balancedQuestion;
  const questions = data.flatMap(row => {
    const item = questionSchema.safeParse(row.payload_json).data;
    if (!assignedIds && row.is_selectable === false) {
      if (item) blocked.add(promptKey(item.prompt));
      return [];
    }
    if (!item || !eligible(item)) return [];
    return [{ ...item, id: row.id, seed: row.generation_key === "starter:" + slug, exhibit: diagnosticExhibit(row.generation_key) }];
  });
  if (edition === "check-v2" || edition === "check-v3") {
    const seed = learner + ":" + slug + ":" + day;
    const probes = new Map(questions.map(item => [item.id, {
      prompt: item.prompt, options: [...item.options], correctIndex: item.correctIndex, mentalMathOnly: item.mentalMathOnly ?? false,
      exhibit: item.exhibit, explanation: item.explanation,
    }]));
    function add(ref: string, probe: SkillProbe | undefined, index: number) {
      if (probe) probes.set(ref, { prompt: probe[0], options: probe.slice(1), correctIndex: 0,
        mentalMathOnly: false, exhibit: exhibitFor(slug, index), explanation: caseFeedback(slug, index, probe[1]) });
    }
    add("companion", skillCheckCompanions[slug], -1);
    skillCases[slug]?.forEach((probe, index) => add("case" + index, probe, index));
    const rank = (id: string) => createHash("sha256").update(seed + ":" + id).digest("hex");
    const poolRank = (id: string) => createHash("sha256").update(learner + ":" + slug + ":" + id).digest("hex");
    const pool = [...probes.keys()].filter(id => !blocked.has(promptKey(probes.get(id)!.prompt)))
      .sort((a, b) => poolRank(a).localeCompare(poolRank(b)));
    const offset = Math.floor(Date.parse(day) / 86_400_000) % Math.max(1, pool.length);
    const rotated = [...pool.slice(offset), ...pool.slice(0, offset)];
    const visual = rotated.find(id => probes.get(id)?.exhibit);
    const ordered = visual ? [visual, ...rotated.filter(id => id !== visual)] : rotated;
    // Rank fresh checks only. Keep the persisted references authoritative
    // on resume, and preserve four unique prompts in a small offline bank.
    const quality = (id: string) => {
      const probe = probes.get(id)!;
      return choiceQuality(probe.options, probe.correctIndex);
    };
    ordered.sort((a, b) => Number(quality(a) < 0.5) - Number(quality(b) < 0.5));
    const selected: string[] = [];
    const prompts = new Set<string>();
    const correctTexts = new Set<string>();
    for (const preferNewAnswer of [true, false]) {
      for (const id of ordered) {
        const probe = probes.get(id)!;
        const key = promptKey(probe.prompt), correct = promptKey(probe.options[probe.correctIndex]);
        if (selected.length === 4 || prompts.has(key) || (preferNewAnswer && correctTexts.has(correct))) continue;
        selected.push(id); prompts.add(key); correctTexts.add(correct);
      }
    }
    const pinned = assignedIds?.slice(1) ?? selected.sort((a, b) => rank(a).localeCompare(rank(b)));
    if (pinned.length !== 4 || pinned.some(id => !probes.has(id))) return null;
    const shuffle = edition === "check-v2" ? optionOrder : placementOrder;
    return { bankIds: [edition, ...pinned], items: pinned.map((id, i) => {
      const probe = probes.get(id)!;
      const order = shuffle(seed, i, id, probe.correctIndex, probe.options.length);
      return { question: { prompt: probe.prompt, options: order.map(n => probe.options[n]),
        mentalMathOnly: probe.mentalMathOnly, exhibit: probe.exhibit } as CheckQuestion,
        answer: order.indexOf(probe.correctIndex), explanation: probe.explanation };
    }) };
  }
  const primary = assignedIds ? questions.find(item => item.id === assignedIds[0]) : questions.find(item => item.seed) ?? questions[0];
  if (!primary) return null;
  const alternate = skillCheckCompanions[slug];
  const bankSecondary = alternate ? undefined : assignedIds
    ? questions.find(item => item.id === assignedIds[1])
    : questions.find(item => item.prompt.toLowerCase() !== primary.prompt.toLowerCase());
  const secondary = alternate ? {
    prompt: alternate[0], options: alternate.slice(1), correctIndex: 0, mentalMathOnly: primary.mentalMathOnly,
  } : bankSecondary;
  if (!secondary) return null;
  return {
    bankIds: bankSecondary ? [primary.id, bankSecondary.id] : [primary.id],
    items: [primary, secondary].map(({ prompt, options, correctIndex, mentalMathOnly }) =>
      permute(learner + ":" + day, slug, prompt, options, correctIndex, mentalMathOnly ?? undefined)),
  };
}

const checkpointSchema = z.object({
  assignment: z.array(z.string()).length(5), index: z.number().int().min(0).max(3),
  choice: z.number().int().min(0).max(3), correct: z.boolean(), message: z.string(),
});
type Checkpoint = z.infer<typeof checkpointSchema>;

export async function readCheckpoints(db: SupabaseClient<Database>, learner: string, receipt: string) {
  const { data, error } = await db.from("outclass_progress_events").select("context")
    .eq("user_id", learner).eq("kind", "quick_verify").in("event_key", [0, 1, 2, 3].map(i => receipt + ":item:" + i));
  if (error) throw error;
  return data.map(row => checkpointSchema.parse(row.context)).sort((a, b) => a.index - b.index);
}

export async function recordCheckpoint(db: SupabaseClient<Database>, learner: string, nodeId: string, receipt: string,
  point: Checkpoint, question: CheckQuestion, expected: number) {
  let outcomes: Parameters<typeof recordOutclassProgress>[1]["results"] = [];
  const misses = point.correct ? [] : [{ prompt: question.prompt, chosen: question.options[point.choice], answer: question.options[expected] }];
  if (!point.correct) {
    const { data, error } = await db.from("outclass_user_skill_states").select("irt_theta")
      .eq("user_id", learner).eq("skill_node_id", nodeId).maybeSingle();
    if (error) throw error;
    outcomes = [{ skill_node_id: nodeId, irt_theta: data?.irt_theta ?? 0, status: "gap", mastery_prob: 0.3 }];
  }
  const event = await recordOutclassProgress(learner, { key: receipt + ":item:" + point.index,
    kind: "quick_verify", context: { ...point, nodeId, partial: true, misses }, results: outcomes });
  // The database returns the original receipt on retries or a concurrent submission.
  return checkpointSchema.parse(z.object({ context: z.unknown() }).parse(event).context);
}

const foundations: Record<OutclassSubjectId, WorkedSkillExample> = {
  reading: { skill: "Listen for the end of a word", prompt: "Do cat and hat sound like they belong in a rhyme?",
    answer: "Yes, cat and hat rhyme.", explanation: "Say them aloud. Both end with the /at/ sound." },
  writing: { skill: "Tell a story in order", prompt: "What comes between washing strawberries and eating them?",
    answer: "Cut or prepare the strawberries.", explanation: "The middle event connects the beginning to the ending." },
  math: { skill: "Count and compare", prompt: "One basket holds 4 pears and another holds 7. Which has more?",
    answer: "The basket with 7 pears.", explanation: "Match four pairs of pears. Three remain in the basket of seven, so it has more." },
  science: { skill: "Sort by what you observe", prompt: "Can you sort a window, a shiny mirror, and a clear bottle by looking through them?",
    answer: "The window and bottle are see-through. The mirror goes in the other group.",
    explanation: "Test the same observable property for each object. Shiny and see-through describe different properties." },
  engineering: { skill: "Choose a tool by its job", prompt: "What tool can cut a rectangle out of a single sheet of paper?",
    answer: "Scissors.", explanation: "They cut along the mark. A ruler can help draw the line before you cut it." },
  arts: { skill: "Follow a repeating rule", prompt: "An artist paints green, blue, yellow, green, blue. What comes next?",
    answer: "Yellow.", explanation: "The smallest repeating group is green, blue, yellow. It starts over in the same order." },
};

export async function workedSkillExample(
  db: SupabaseClient<Database>,
  node: Pick<OutclassSkillNode, "subject_id" | "prerequisite_ids">,
): Promise<WorkedSkillExample> {
  const first = node.prerequisite_ids[0];
  if (!first) return foundations[node.subject_id];
  const [{ data: source }, { data: items }] = await Promise.all([
    db.from("outclass_skill_nodes").select("slug,title").eq("id", first).maybeSingle(),
    db.from("outclass_item_bank").select("generation_key,payload_json").eq("skill_node_id", first)
      .eq("item_type", "mcq").eq("is_ai_generated", false).eq("is_selectable", true).order("generation_key").limit(8),
  ]);
  // Teach from a prerequisite example so the target verification answers stay independent.
  const seed = questionSchema.safeParse(items?.find(item => item.generation_key === "starter:" + source?.slug)?.payload_json).data;
  return seed && source ? {
    skill: source.title, prompt: seed.prompt, answer: seed.options[seed.correctIndex], explanation: seed.explanation,
  } : foundations[node.subject_id];
}

export async function readCheckResult(db: SupabaseClient<Database>, learner: string, receipt: string): Promise<CheckResult | null> {
  const { data, error } = await db.from("outclass_progress_events").select("context,xp_awarded")
    .eq("user_id", learner).eq("event_key", receipt).eq("kind", "quick_verify").maybeSingle();
  if (error) throw error;
  const result = checkResultSchema.safeParse(data?.context).data;
  return data && result ? { ...result, xpAwarded: data.xp_awarded } : null;
}

export async function recordSkillCheck(
  db: SupabaseClient<Database>, learner: string, nodeId: string, receipt: string, correctCount: number,
  totalCount = 2, misses: NonNullable<CheckResult["misses"]> = [],
) {
  const { data: state, error } = await db.from("outclass_user_skill_states").select("irt_theta")
    .eq("user_id", learner).eq("skill_node_id", nodeId).maybeSingle();
  if (error) throw error;
  await recordOutclassProgress(learner, {
    kind: "quick_verify",
    key: receipt,
    context: { nodeId, correctCount, totalCount, misses },
    results: [{
      skill_node_id: nodeId, mastery_prob: correctCount === totalCount ? 0.9 : (correctCount + 0.5) / (totalCount + 1),
      irt_theta: state?.irt_theta ?? 0, status: correctCount === totalCount ? "mastered" : "gap",
    }],
  });
  // Use the persisted winner if two tabs submit the same check simultaneously.
  const saved = await readCheckResult(db, learner, receipt);
  if (!saved) throw new Error("Quick Verify progress receipt is unavailable.");
  return saved;
}
