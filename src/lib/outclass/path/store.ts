import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../types";
import type { SavedPath } from "./plan";

type Row = SavedPath & { user_id: string };
type PathDatabase = {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & {
      outclass_learning_paths: { Row: Row; Insert: Row; Update: Partial<Row>; Relationships: [] };
    };
  };
};

export function paths(database: SupabaseClient<Database>) {
  return (database as unknown as SupabaseClient<PathDatabase>).from("outclass_learning_paths");
}

// A missing migration must not prevent loading a dashboard or preview.
// Keep "no preference yet" distinct from a read failure when editing.
export async function readPath(database: SupabaseClient<Database>, learnerId: string) {
  try {
    const { data, error } = await paths(database).select("target_node_id,weekly_minutes,started_at")
      .eq("user_id", learnerId).maybeSingle();
    return { saved: error ? null : data, available: !error };
  } catch {
    return { saved: null, available: false };
  }
}

export async function savedPath(database: SupabaseClient<Database>, learnerId: string): Promise<SavedPath | null> {
  return (await readPath(database, learnerId)).saved;
}

export async function savePath(admin: SupabaseClient<Database>, learnerId: string, goal: string, minutes: SavedPath["weekly_minutes"]) {
  const previous = await readPath(admin, learnerId);
  if (!previous.available) return false;
  const { error } = await paths(admin).upsert({
    user_id: learnerId, target_node_id: goal, weekly_minutes: minutes,
    started_at: previous.saved?.target_node_id === goal ? previous.saved.started_at : new Date().toISOString(),
  }, { onConflict: "user_id" });
  return !error;
}
