import type { NextRequest } from "next/server";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost } from "@/lib/outclass/auth";
import { GenerationError } from "@/lib/outclass/generation/service";
import { learnerHasOutclassAccess } from "@/lib/outclass/guardian";
import { lessonActionSchema } from "@/lib/outclass/lessons/contract";
import { readLessonRouteId } from "@/lib/outclass/lessons/route-id";
import { LessonRunError, openLessonRun, showLessonRun, submitLessonRun } from "@/lib/outclass/lessons/service";

export const maxDuration = 35;

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ lessonId: string }> }) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return reply({ error: "Invalid request origin." }, 403);
  }
  const auth = await getOutclassAuthClient(await getOutclassHost());
  if (!auth) return reply({ error: "Outclass authentication is unavailable." }, 503);
  const verified = await auth.auth.getClaims();
  const learner = verified.data?.claims.sub;
  if (verified.error || !learner) return reply({ error: "Sign in to continue the lesson." }, 401);

  const target = readLessonRouteId((await params).lessonId);
  if (!target) return reply({ error: "This lesson is unavailable." }, 404);
  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
    return reply({ error: "Use application/json." }, 415);
  }
  if (Number(request.headers.get("content-length")) > 4096) {
    return reply({ error: "The submission is too large." }, 413);
  }
  const input = lessonActionSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply({ error: "This submission is incomplete." }, 400);

  const db = createOutclassAdminClient();
  if (!db) return reply({ error: "Lesson storage is unavailable." }, 503);
  if (!(await learnerHasOutclassAccess(learner))) return reply({ error: "Finish Outclass setup before starting a lesson." }, 403);

  try {
    if (input.data.action === "start") {
      const run = await openLessonRun(db, learner, target, input.data.restart ?? false);
      return reply({ view: await showLessonRun(db, learner, run) });
    }

    const { runId, version, submission } = input.data;
    const result = await submitLessonRun(db, learner, target, runId, version, submission);
    const view = await showLessonRun(db, learner, result.run);
    return reply({ view, feedback: result.feedback }, result.stale ? 409 : 200);
  } catch (error) {
    if (error instanceof LessonRunError || error instanceof GenerationError) {
      return reply({ error: error.message }, error.status);
    }
    console.error("Outclass lesson storage failed.");
    return reply({ error: "This lesson is temporarily unavailable." }, 503);
  }
}
