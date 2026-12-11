import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createOutclassAdminClient } from "./admin";
import { placementOrder } from "./adaptive-order";
import { diagnosticBank, materializeProbe, varyPresentation } from "./diagnostic-bank";
import { questionSchema, type Question } from "./generation/schemas";
import { sealOutclassSelection } from "./item-selection";
import { learnerSkillStates } from "./skill-evidence";
import type { Database } from "./types";

export async function dueReview(db: SupabaseClient<Database>, userId: string, nodeId?: string) {
  const now = new Date().toISOString();
  // The reward ledger preserves lifetime mastery. Filter the ordered schedule
  // through current evidence, continuing past skills reopened for practice.
  const batch = 32;
  for (let start = 0; ; start += batch) {
    let query = db.from("outclass_user_skill_states")
      .select("skill_node_id,next_review_at,outclass_skill_nodes(title,subject_id)")
      .eq("user_id", userId).eq("status", "mastered").lte("next_review_at", now);
    if (nodeId) query = query.eq("skill_node_id", nodeId);
    const { data, error } = await query.order("next_review_at").order("skill_node_id").range(start, start + batch - 1);
    if (error) throw error;
    if (!data.length) return null;
    const current = await learnerSkillStates(db, userId, data.map(row => row.skill_node_id));
    if (current.error) throw current.error;
    const mastered = new Set(current.data.filter(s => s.status === "mastered").map(s => s.skill_node_id));
    const due = data.find(row => mastered.has(row.skill_node_id));
    if (due || data.length < batch || nodeId) return due ?? null;
  }
}

type Assignment = { learner: string; receipt: string };

export async function reviewQuestion(nodeId: string, assignment: Assignment | null, assignedId?: string) {
  const db = createOutclassAdminClient();
  if (!db) return null;
  // A purpose-separated signature stays on the server. Sending the seed with
  // the client receipt would make the correct slot predictable.
  const seed = assignment && sealOutclassSelection(assignment.learner, assignment.receipt + ":order", [nodeId]);
  if (assignment && !seed) return null;
  function present(id: string, payload: Question) {
    if (!seed) return { id, ...payload }; // Existing signed assignments used canonical order.
    const order = placementOrder(seed, 0, id, payload.correctIndex, payload.options.length);
    return { id, ...payload, options: order.map(i => payload.options[i]), correctIndex: order.indexOf(payload.correctIndex) };
  }

  const bank = db.from("outclass_item_bank").select("id,skill_node_id,difficulty,generation_key,payload_json,is_selectable")
    .eq("skill_node_id", nodeId).eq("item_type", "mcq").eq("is_ai_generated", false);
  if (assignedId) {
    const { data, error } = await bank.eq("id", assignedId).maybeSingle();
    if (error) throw error;
    const payload = questionSchema.safeParse(data?.payload_json).data;
    return data && payload ? present(data.id, payload) : null;
  }
  if (!seed) return null;
  const [node, rows] = await Promise.all([
    db.from("outclass_skill_nodes").select("*").eq("id", nodeId).maybeSingle(), bank.order("id"),
  ]);
  if (node.error || rows.error) throw node.error || rows.error;
  if (!node.data) return null;
  // Web and native reviews both present text, so use the sprint's exhibit-free pool.
  const items = diagnosticBank([node.data], rows.data, "sprint");
  varyPresentation(items, seed, new Set(), new Set());
  const priority = (item: typeof items[number]) => (item.quality ?? 1) + (item.preference ?? 0);
  items.sort((a, b) => priority(b) - priority(a));
  if (!items.length) return null;
  const item = await materializeProbe(db, items[0]) ?? items.find(candidate => !candidate.draft);
  return item ? present(item.id, item.payload) : null;
}

export function reviewReceipt(nodeId: string, nextReviewAt: string): string {
  return `review:${nodeId}:${new Date(nextReviewAt).toISOString()}`;
}
