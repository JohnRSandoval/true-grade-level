import type { NextRequest } from "next/server";
import { getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost } from "@/lib/outclass/auth";
import { diagnosticActionSchema } from "@/lib/outclass/diagnostic-contract";
import { DiagnosticError, performDiagnosticAction } from "@/lib/outclass/diagnostic-store";
import { learnerHasOutclassAccess } from "@/lib/outclass/guardian";

export const maxDuration = 45;

function respond(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return respond({ error: "Invalid request origin." }, 403);
  }
  const auth = await getOutclassAuthClient(await getOutclassHost());
  if (!auth) return respond({ error: "Diagnostic authentication is unavailable." }, 503);
  const verified = await auth.auth.getClaims();
  const learner = verified.data?.claims.sub;
  if (verified.error || !learner) return respond({ error: "Sign in to Outclass." }, 401);

  const input = diagnosticActionSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return respond({ error: "Invalid diagnostic action." }, 400);
  if (!(await learnerHasOutclassAccess(learner))) return respond({ error: "Finish Outclass setup before starting your diagnostic." }, 403);

  try {
    return respond({ view: await performDiagnosticAction(learner, input.data) });
  } catch (error) {
    if (error instanceof DiagnosticError) return respond({ error: error.message }, error.status);
    return respond({ error: "The diagnostic is temporarily unavailable. Please retry." }, 503);
  }
}
