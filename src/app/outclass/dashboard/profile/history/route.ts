import type { NextRequest } from "next/server";
import { z } from "zod";
import { getOutclassAuthClient, getOutclassHost, outclassSignedInDestination } from "@/lib/outclass/auth";
import { summarizeDiagnostic, type DiagnosticHistoryPage } from "@/lib/outclass/profile";

const pageSize = 8;
const cursorSchema = z.object({ completedAt: z.iso.datetime({ offset: true }), id: z.uuid() });

function reply(body: DiagnosticHistoryPage | { error: string }, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: NextRequest) {
  const supabase = await getOutclassAuthClient(await getOutclassHost());
  const verified = await supabase?.auth.getClaims();
  const userId = verified?.data?.claims.sub;
  if (!supabase || verified?.error || !userId) return reply({ error: "Sign in to see your diagnostics." }, 401);
  if (await outclassSignedInDestination(supabase, "/dashboard", userId) !== "/dashboard") {
    return reply({ error: "Finish setup to see your diagnostics." }, 403);
  }

  const { searchParams } = request.nextUrl;
  const completedAt = searchParams.get("completedAt");
  const id = searchParams.get("id");
  let query = supabase.from("outclass_diagnostic_sessions").select("id,completed_at,duration_minutes,subject_scores_json")
    .eq("user_id", userId).eq("status", "completed").not("completed_at", "is", null)
    .order("completed_at", { ascending: false }).order("id", { ascending: false }).limit(pageSize + 1);

  if (completedAt !== null || id !== null) {
    const cursor = cursorSchema.safeParse({ completedAt, id });
    if (!cursor.success) return reply({ error: "Invalid diagnostic history page." }, 400);
    const time = cursor.data.completedAt;
    query = query.or(`completed_at.lt.${time},and(completed_at.eq.${time},id.lt.${cursor.data.id})`);
  }

  const { data, error } = await query;
  if (error) return reply({ error: "Your diagnostic history couldn’t load. Try again." }, 503);
  const sessions = data.slice(0, pageSize).flatMap(row => row.completed_at
    ? [summarizeDiagnostic({ ...row, completed_at: row.completed_at })] : []);
  const last = sessions.at(-1);
  return reply({ sessions, next: data.length > pageSize && last ? { completedAt: last.completedAt, id: last.id } : null });
}
