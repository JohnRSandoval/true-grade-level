import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "./admin";
import { getOutclassHost, getOutclassSession } from "./auth";
import { diagnosticHistoryReply as reply } from "./diagnostic-history";

export async function guardianInsightsAccess(request: NextRequest) {
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status === "unavailable") return reply({ error: "Outclass authentication is unavailable." }, 503);
  if (session.status === "signed-out") return reply({ error: "Sign in to see learner progress." }, 401);
  if (session.mode !== "guardian") return reply({ error: "Unlock the guardian dashboard to see learner progress." }, 403);
  const child = z.uuid().safeParse(request.nextUrl.searchParams.get("child")).data;
  if (!child) return reply({ error: "Choose a learner profile." }, 400);
  const owned = await session.supabase.from("outclass_child_profiles").select("id")
    .eq("id", child).eq("guardian_user_id", session.accountId).maybeSingle();
  if (owned.error) return reply({ error: "Learner progress could not be loaded." }, 503);
  if (!owned.data) return reply({ error: "Learner profile not found." }, 404);
  const db = createOutclassAdminClient();
  return db ? { db, child: owned.data.id } : reply({ error: "Learner progress could not be loaded." }, 503);
}
