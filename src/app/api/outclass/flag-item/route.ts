import type { NextRequest } from "next/server";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { itemFlagRequestSchema } from "@/lib/outclass/item-flags";

function respond(body: { ok: true } | { error: string }, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return respond({ error: "Invalid request origin." }, 403);
  }

  try {
    const session = await getOutclassSession(await getOutclassHost());
    if (session.status === "unavailable") return respond({ error: "Reporting is temporarily unavailable." }, 503);
    if (session.status === "signed-out") return respond({ error: "Sign in to Outclass to report an issue." }, 401);
    if (!session.learnerId) return respond({ error: "Open a learner activity before reporting an issue." }, 403);

    const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (contentType !== "application/json") return respond({ error: "Use application/json." }, 415);
    if (Number(request.headers.get("content-length")) > 2_000) return respond({ error: "Your report is too long." }, 413);
    const input = itemFlagRequestSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) return respond({ error: "Check your report and try again." }, 400);

    const db = createOutclassAdminClient();
    if (!db) return respond({ error: "Reporting is temporarily unavailable." }, 503);

    const { target, reason, note } = input.data;
    const { error } = await db.rpc("outclass_report_item", {
      reporter_id: session.accountId,
      learner_id: session.learnerId,
      bank_item: target.itemId,
      activity: target.activityId,
      report_context: target.context,
      report_reason: reason,
      report_note: note || undefined,
      report_stage: target.context === "lesson" ? target.stage : undefined,
    });
    if (error?.code === "P0002") return respond({ error: "This item was not found in the activity." }, 404);
    if (error) throw error;
    return respond({ ok: true }, 200);
  } catch {
    return respond({ error: "Reporting is temporarily unavailable. Try again." }, 503);
  }
}
