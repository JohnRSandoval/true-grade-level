import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import type { Database, Json } from "@/lib/outclass/types";
import { maxSprintQuestions, SPRINT_SHARE_TOKEN, sprintAttemptSchema, sprintIdSchema, sprintPublicMapSchema, type SprintAttempt } from "./contract";

type SprintRow = Omit<SprintAttempt, "state" | "result_json" | "public_snapshot"> & {
  state: Json;
  result_json: Json | null;
  public_snapshot: Json | null;
};
type SprintUpdate = Partial<Pick<SprintAttempt,
  "state" | "updated_at" | "completed_at" | "result_json" | "share_token" | "public_snapshot"
>>;
type SprintDatabase = {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & {
      outclass_sprint_attempts: { Row: SprintRow; Insert: SprintRow; Update: Partial<SprintRow>; Relationships: [] };
    };
  };
};

function sprintTable() {
  const db = createOutclassAdminClient() as unknown as SupabaseClient<SprintDatabase> | null;
  return db?.from("outclass_sprint_attempts") ?? null;
}

function needsSprintTable() {
  const table = sprintTable();
  if (!table) throw new Error("Outclass sprint storage is unavailable.");
  return table;
}

function missingTable(code: string) {
  return code === "42P01" || code === "PGRST205";
}

export async function readOwnedSprint(id: string, owner: string | null) {
  if (!owner || !sprintIdSchema.safeParse(id).success) return null;
  const table = sprintTable();
  if (!table) return null;
  const { data, error } = await table.select("*").eq("id", id).eq("owner_hash", owner).maybeSingle();
  if (error && !missingTable(error.code)) throw error;
  return data ? sprintAttemptSchema.parse(data) : null;
}

export async function readOpenSprint(owner: string) {
  const { data, error } = await needsSprintTable().select("*").eq("owner_hash", owner)
    .is("completed_at", null).maybeSingle();
  if (error) throw error;
  return data ? sprintAttemptSchema.parse(data) : null;
}

export async function readLatestCompletedSprint(owner: string | null) {
  if (!owner) return null;
  const table = sprintTable();
  if (!table) return null;
  const { data, error } = await table.select("id,completed_at").eq("owner_hash", owner)
    .not("completed_at", "is", null).order("completed_at", { ascending: false }).limit(1).maybeSingle();
  if (error && !missingTable(error.code)) throw error;
  return data;
}

// Deprioritize items from this browser's last completed check. A fresh check
// never carries forward the old grade, accuracy or answers as new evidence.
export async function recentSprintItems(owner: string) {
  const { data } = await needsSprintTable().select("result_json").eq("owner_hash", owner)
    .not("completed_at", "is", null).order("completed_at", { ascending: false }).limit(1).maybeSingle();
  const parsed = z.object({ responses: z.array(z.object({ item_id: z.uuid() })).max(maxSprintQuestions) })
    .safeParse(data?.result_json);
  return parsed.success ? parsed.data.responses.map(item => item.item_id) : [];
}

export async function readPublicSprint(token: string) {
  if (!SPRINT_SHARE_TOKEN.test(token)) return null;
  const table = sprintTable();
  if (!table) return null;
  const { data, error } = await table.select("public_snapshot").eq("share_token", token).maybeSingle();
  if (error && !missingTable(error.code)) throw error;
  return sprintPublicMapSchema.safeParse(data?.public_snapshot).data ?? null;
}

export async function createSprint(attempt: SprintAttempt) {
  const { data, error } = await needsSprintTable().insert(attempt).select("*").single();
  if (error?.code === "23505") {
    const open = await readOpenSprint(attempt.owner_hash);
    if (open) return open;
  }
  if (error) throw error;
  return sprintAttemptSchema.parse(data);
}

export async function updateSprint(attempt: SprintAttempt, changes: SprintUpdate) {
  const { data, error } = await needsSprintTable().update({ ...changes, version: attempt.version + 1 })
    .eq("id", attempt.id).eq("owner_hash", attempt.owner_hash).eq("version", attempt.version)
    .select("*").maybeSingle();
  if (error) throw error;
  return data ? sprintAttemptSchema.parse(data) : null;
}
