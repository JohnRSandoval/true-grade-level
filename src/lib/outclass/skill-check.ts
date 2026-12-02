import "server-only";

import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { recordOutclassProgress } from "./achievements";
import { skillCheckCompanions } from "./skill-check-companions";
import { isUsableQuestion, questionSchema } from "./generation/schemas";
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
    answer: order.indexOf(correctIndex),
  };
}

export async function getCheckItems(
  db: SupabaseClient<Database>, learner: string, nodeId: string, slug: string, day: string, assignedIds?: string[],
) {
  let query = db.from("outclass_item_bank").select("id,payload_json,generation_key")
    .eq("skill_node_id", nodeId).eq("item_type", "mcq");
  query = assignedIds ? query.in("id", assignedIds) : query.eq("is_selectable", true);
  const { data, error } = await query.order("is_ai_generated").order("id").limit(16);
  if (error) throw error;

  const questions = data.flatMap(row => {
    const item = questionSchema.safeParse(row.payload_json).data;
    return item && isUsableQuestion(item) ? [{ ...item, id: row.id, seed: row.generation_key === "starter:" + slug }] : [];
  });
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
  // Teach from a prerequisite example so the two target verification answers stay independent.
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
) {
  const { data: state, error } = await db.from("outclass_user_skill_states").select("irt_theta")
    .eq("user_id", learner).eq("skill_node_id", nodeId).maybeSingle();
  if (error) throw error;
  await recordOutclassProgress(learner, {
    kind: "quick_verify",
    key: receipt,
    context: { correctCount },
    results: correctCount === 2 ? [{
      skill_node_id: nodeId, mastery_prob: 0.9, irt_theta: state?.irt_theta ?? 0, status: "mastered",
    }] : [],
  });
  // Use the persisted winner if two tabs submit the same check simultaneously.
  const saved = await readCheckResult(db, learner, receipt);
  if (!saved) throw new Error("Quick Verify progress receipt is unavailable.");
  return saved;
}
