import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";

const badgeSelection = z.object({ id: z.string().regex(/^[a-z0-9-]{1,60}$/), pinned: z.boolean() });

function reply(data: object, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return reply({ error: "Invalid request origin." }, 403);
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status === "unavailable") return reply({ error: "Outclass authentication is unavailable." }, 503);
  if (session.status === "signed-out") return reply({ error: "Sign in to update your showcase." }, 401);
  const learner = session.learnerId;
  if (!learner) return reply({ error: "Open a learner profile to update its showcase." }, 403);
  const selected = badgeSelection.safeParse(await request.json().catch(() => null));
  if (!selected.success) return reply({ error: "Choose a badge to pin or unpin." }, 400);
  const admin = createOutclassAdminClient();
  const unavailable = "Your showcase couldn’t be updated. Try again.";
  if (!admin) return reply({ error: unavailable }, 503);
  const { data, error } = await admin.rpc("outclass_set_showcase_badge", {
    learner_id: learner, badge_id: selected.data.id, pinned: selected.data.pinned,
  });
  if (error?.code === "22023") return reply({ error: error.message }, 400);
  if (error || !data) return reply({ error: unavailable }, 503);
  return reply({ ids: data });
}
