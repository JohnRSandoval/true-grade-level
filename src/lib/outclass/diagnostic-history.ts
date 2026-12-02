import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { summarizeDiagnostic, type DiagnosticHistoryPage } from "./profile";
import type { Database } from "./types";

const pageSize = 8;
const cursorSchema = z.object({ completedAt: z.iso.datetime({ offset: true }), id: z.uuid() });

export function diagnosticHistoryReply(body: DiagnosticHistoryPage | { error: string }, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function readOutclassDiagnosticHistory(database: SupabaseClient<Database>, learnerId: string, searchParams: URLSearchParams) {
  const completedAt = searchParams.get("completedAt");
  const id = searchParams.get("id");
  let query = database.from("outclass_diagnostic_sessions").select("id,completed_at,duration_minutes,subject_scores_json")
    .eq("user_id", learnerId).eq("status", "completed").not("completed_at", "is", null)
    .order("completed_at", { ascending: false }).order("id", { ascending: false }).limit(pageSize + 1);

  if (completedAt !== null || id !== null) {
    const cursor = cursorSchema.safeParse({ completedAt, id });
    if (!cursor.success) return diagnosticHistoryReply({ error: "Invalid diagnostic history page." }, 400);
    const time = cursor.data.completedAt;
    query = query.or(`completed_at.lt.${time},and(completed_at.eq.${time},id.lt.${cursor.data.id})`);
  }

  const { data, error } = await query;
  if (error) return diagnosticHistoryReply({ error: "Diagnostic history couldn’t load. Try again." }, 503);
  const sessions = data.slice(0, pageSize).flatMap(row => row.completed_at
    ? [summarizeDiagnostic({ ...row, completed_at: row.completed_at })] : []);
  const last = sessions.at(-1);
  return diagnosticHistoryReply({ sessions, next: data.length > pageSize && last ? { completedAt: last.completedAt, id: last.id } : null });
}
