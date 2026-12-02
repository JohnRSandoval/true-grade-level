import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createOutclassAdminClient } from "./admin";
import { questionSchema } from "./generation/schemas";
import type { Database } from "./types";

export async function dueReview(db: SupabaseClient<Database>, userId: string, nodeId?: string) {
  let query = db.from("outclass_user_skill_states")
    .select("skill_node_id,next_review_at,outclass_skill_nodes(title,subject_id)")
    .eq("user_id", userId)
    .eq("status", "mastered")
    .lte("next_review_at", new Date().toISOString());
  if (nodeId) query = query.eq("skill_node_id", nodeId);
  const { data, error } = await query.order("next_review_at").limit(1).maybeSingle();
  if (error) throw error;
  return data;
}

export async function reviewQuestion(nodeId: string, assignedId?: string) {
  const db = createOutclassAdminClient();
  if (!db) return null;
  let query = db.from("outclass_item_bank").select("id,payload_json")
    .eq("skill_node_id", nodeId).eq("item_type", "mcq").eq("is_ai_generated", false);
  query = assignedId ? query.eq("id", assignedId) : query.eq("is_selectable", true);
  const { data, error } = await query.order("id").limit(1).maybeSingle();
  if (error) throw error;
  const payload = questionSchema.safeParse(data?.payload_json).data;
  return data && payload ? { id: data.id, ...payload } : null;
}

export function reviewReceipt(nodeId: string, nextReviewAt: string): string {
  return `review:${nodeId}:${new Date(nextReviewAt).toISOString()}`;
}
