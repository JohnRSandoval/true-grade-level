import type { NextRequest } from "next/server";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { diagnosticActionSchema } from "@/lib/outclass/diagnostic-contract";
import { DiagnosticError, performDiagnosticAction } from "@/lib/outclass/diagnostic-store";

export const maxDuration = 45;

function respond(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return respond({ error: "Invalid request origin." }, 403);
  }
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status === "unavailable") return respond({ error: "Diagnostic authentication is unavailable." }, 503);
  if (session.status === "signed-out") return respond({ error: "Sign in to Outclass." }, 401);

  const input = diagnosticActionSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return respond({ error: "Invalid diagnostic action." }, 400);
  if (!session.learnerId) return respond({ error: "Open a learner profile before starting your diagnostic." }, 403);

  try {
    return respond({ view: await performDiagnosticAction(session.learnerId, input.data) });
  } catch (error) {
    if (error instanceof DiagnosticError) return respond({ error: error.message }, error.status);
    return respond({ error: "The diagnostic is temporarily unavailable. Please retry." }, 503);
  }
}
