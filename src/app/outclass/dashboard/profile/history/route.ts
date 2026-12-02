import type { NextRequest } from "next/server";
import { getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { diagnosticHistoryReply as reply, readOutclassDiagnosticHistory } from "@/lib/outclass/diagnostic-history";

export async function GET(request: NextRequest) {
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status === "unavailable") return reply({ error: "Outclass authentication is unavailable." }, 503);
  if (session.status === "signed-out") return reply({ error: "Sign in to see your diagnostics." }, 401);
  if (!session.learnerId) return reply({ error: "Open a learner profile to see its diagnostics." }, 403);

  return readOutclassDiagnosticHistory(session.database, session.learnerId, request.nextUrl.searchParams);
}
