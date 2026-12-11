import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { readOutclassSelection } from "@/lib/outclass/item-selection";
import { checkDay, checkReceiptKey, getCheckItems, readCheckResult, readCheckpoints, recordCheckpoint, recordSkillCheck } from "@/lib/outclass/skill-check";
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
  if (Number(request.headers.get("content-length")) > 2048) return reply({ error: "The submission is too large." }, 413);

  const nodeId = z.uuid().safeParse((await params).nodeId).data;
  const input = checkSubmissionSchema.safeParse(await request.json().catch(() => null)).data;
  if (!nodeId || !input) return reply({ error: "Choose an answer for each question." }, 400);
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
    const index = input.answers.length - 1;
    const total = check.items.length;
    if (index >= total || (!input.checkpoint && input.answers.length !== total)) return reply({ error: "Incomplete skill check." }, 400);
    let answers = input.answers;
    if (selectedIds[0] === "check-v2" || selectedIds[0] === "check-v3") {
      if (!input.checkpoint) return reply({ error: "Check each answer before finishing." }, 400);
      const saved = await readCheckpoints(db, learner, receipt);
      if (index > saved.length || saved.some(p => p.assignment.join() !== selectedIds.join())
        || saved.slice(0, index).some(p => p.choice !== answers[p.index])) return reply({ error: "Reload to resume your saved answers." }, 409);
      const item = check.items[index];
      const choice = answers[index];
      const correct = item.answer === choice;
      const point = saved[index] ?? await recordCheckpoint(db, learner, nodeId, receipt,
        { assignment: selectedIds, index, correct, choice,
          message: item.explanation === item.question.options[item.answer]
            ? "The answer is “" + item.explanation + "”." : item.explanation }, item.question, item.answer);
      if (point.assignment.join() !== selectedIds.join()) return reply({ error: "Reload to resume this check." }, 409);
      const feedback = { correct: point.correct, message: point.message, choice: point.choice };
      if (index < total - 1) return reply({ feedback });
      answers = [...saved.slice(0, index).map(p => p.choice), point.choice];
    } else if ((await readCheckpoints(db, learner, receipt)).length) {
      return reply({ error: "Resume this four-question check on the web or in the updated app." }, 409);
    }
    const misses = check.items.flatMap((item, i) => item.answer === answers[i] ? [] : [{
      prompt: item.question.prompt, chosen: item.question.options[answers[i]], answer: item.question.options[item.answer],
    }]);
    return reply({ result: await recordSkillCheck(db, learner, nodeId, receipt, total - misses.length, total, misses) });
  } catch {
    return reply({ error: "Couldn’t save this check. Try again shortly." }, 503);
  }
}
