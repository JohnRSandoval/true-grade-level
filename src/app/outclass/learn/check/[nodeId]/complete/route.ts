import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { readOutclassSelection } from "@/lib/outclass/item-selection";
import { checkDay, checkReceiptKey, getCheckItems, readCheckResult, recordSkillCheck } from "@/lib/outclass/skill-check";
import { checkSubmissionSchema } from "@/lib/outclass/skill-check-contract";

function reply(data: object, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ nodeId: string }> }) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return reply({ error: "Invalid request origin." }, 403);
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status === "unavailable") return reply({ error: "Outclass authentication is unavailable." }, 503);
  if (session.status === "signed-out") return reply({ error: "Sign in to verify this skill." }, 401);
  const learner = session.learnerId;
  if (!learner) return reply({ error: "Open a learner profile to verify this skill." }, 403);
  if (Number(request.headers.get("content-length")) > 500) return reply({ error: "The submission is too large." }, 413);

  const nodeId = z.uuid().safeParse((await params).nodeId).data;
  const input = checkSubmissionSchema.safeParse(await request.json().catch(() => null)).data;
  if (!nodeId || !input) return reply({ error: "Choose an answer for both questions." }, 400);
  const db = createOutclassAdminClient();
  if (!db) return reply({ error: "Skill verification is temporarily unavailable." }, 503);

  try {
    const receipt = checkReceiptKey(nodeId, input.day);
    const existing = await readCheckResult(db, learner, receipt);
    if (existing) return reply({ result: existing, alreadySaved: true });
    const selectedIds = readOutclassSelection(learner, receipt, input.selection);
    if (input.day !== checkDay() || !selectedIds) return reply({ error: "Reload to start today’s check." }, 409);

    const { data: node, error } = await db.from("outclass_skill_nodes").select("slug").eq("id", nodeId).maybeSingle();
    if (error) throw error;
    if (!node) return reply({ error: "This skill is unavailable." }, 404);
    const check = await getCheckItems(db, learner, nodeId, node.slug, input.day, selectedIds);
    if (!check) return reply({ error: "This skill check is temporarily unavailable." }, 503);
    const count = check.items.filter((item, index) => item.answer === input.answers[index]).length;
    return reply({ result: await recordSkillCheck(db, learner, nodeId, receipt, count) });
  } catch {
    return reply({ error: "Couldn’t save this check. Try again shortly." }, 503);
  }
}
