import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { diagnosticHistoryReply as reply, readOutclassDiagnosticHistory } from "@/lib/outclass/diagnostic-history";

export async function GET(request: NextRequest) {
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status === "unavailable") return reply({ error: "Outclass authentication is unavailable." }, 503);
  if (session.status === "signed-out") return reply({ error: "Sign in to see learner diagnostics." }, 401);
  if (session.mode !== "guardian") return reply({ error: "Unlock the guardian dashboard to see learner diagnostics." }, 403);

  const child = z.uuid().safeParse(request.nextUrl.searchParams.get("child")).data;
  if (!child) return reply({ error: "Choose a learner profile." }, 400);
  const db = createOutclassAdminClient();
  const owned = await session.supabase.from("outclass_child_profiles").select("id")
    .eq("id", child).eq("guardian_user_id", session.accountId).maybeSingle();
  if (!db || owned.error) return reply({ error: "Diagnostic history couldn’t load. Try again." }, 503);
  if (!owned.data) return reply({ error: "Learner profile not found." }, 404);
  return readOutclassDiagnosticHistory(db, owned.data.id, request.nextUrl.searchParams);
}
