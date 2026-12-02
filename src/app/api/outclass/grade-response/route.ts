import type { NextRequest } from "next/server";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost } from "@/lib/outclass/auth";
import { canUseOutclassLearning } from "@/lib/outclass/onboarding";
import { studioFeedbackSchema, studioRequestSchema } from "@/lib/outclass/studio/contracts";
import { canUseHostedStudioGrading, gradeStudio } from "@/lib/outclass/studio/grader";
import { createStudioProvider } from "@/lib/outclass/studio/provider";
import { loadStudioContext, recordStudioPass, StudioRequestError } from "@/lib/outclass/studio/service";

export const maxDuration = 5;

const responseBudgetMs = 3650;
const modelBudgetMs = 2350;
const receiptBudgetMs = 650;

function json(body: unknown, status: number, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { ...headers, "Cache-Control": "private, no-store" } });
}

async function gradeRequest(request: NextRequest, deadline: number, signal: AbortSignal) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (authorization && !token) return json({ error: "Invalid authorization." }, 401);

  if (!token) {
    const origin = await getOutclassAuthOrigin();
    if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
      return json({ error: "Invalid request origin." }, 403);
    }
  }

  const auth = await getOutclassAuthClient(await getOutclassHost());
  if (!auth) return json({ error: "Outclass authentication is unavailable." }, 503);
  const verified = await auth.auth.getClaims(token);
  const learner = verified.data?.claims.sub;
  if (verified.error || !learner) return json({ error: "Sign in to Outclass." }, 401);

  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return json({ error: "Use application/json." }, 415);
  if (Number(request.headers.get("content-length")) > 12_000) {
    return json({ error: "Your response is too long." }, 413);
  }

  const input = studioRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return json({ error: "Write a short response for the current lesson step." }, 400);
  signal.throwIfAborted();

  const db = createOutclassAdminClient();
  if (!db) return json({ error: "Studio feedback is temporarily unavailable." }, 503);

  const profile = await db.from("outclass_profiles").select("school_status,parent_email,guardian_verified_at")
    .eq("user_id", learner).abortSignal(signal).maybeSingle();
  if (profile.error || !canUseOutclassLearning(profile.data)) return json({ error: "Finish Outclass setup before opening Studio." }, 403);

  const permitted = await db.rpc("outclass_take_generation_request", { learner_id: learner }).abortSignal(signal);
  if (permitted.error) throw permitted.error;
  if (!permitted.data) return json({ error: "You’ve reached the feedback limit. Try again in a minute." }, 429, { "Retry-After": "60" });

  const { lesson_id: lessonId, stage, response } = input.data;
  const context = await loadStudioContext(db, learner, lessonId, stage, signal);
  const interval = Math.min(modelBudgetMs, deadline - Date.now() - receiptBudgetMs);
  const provider = interval > 0 && !profile.error && canUseHostedStudioGrading(profile.data, response)
    ? createStudioProvider()
    : null;
  const gradeSignal = provider ? AbortSignal.any([signal, AbortSignal.timeout(interval)]) : signal;
  const grade = await gradeStudio(context, response, provider, gradeSignal);

  signal.throwIfAborted();
  const receiptId = grade.passed ? await recordStudioPass(db, learner, lessonId, stage, signal) : null;
  return json(studioFeedbackSchema.parse({ ...grade, receiptId }), 200);
}

export async function POST(request: NextRequest) {
  const deadline = Date.now() + responseBudgetMs;
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(responseBudgetMs)]);
  const unavailable = () => json({ error: "Studio feedback is temporarily unavailable. Your response is still here." }, 503);

  let abortListener: () => void = () => undefined;
  try {
    const timeLimit = new Promise<Response>(resolve => {
      abortListener = () => resolve(unavailable());
      signal.addEventListener("abort", abortListener, { once: true });
      if (signal.aborted) abortListener();
    });
    return await Promise.race([gradeRequest(request, deadline, signal), timeLimit]);
  } catch (error) {
    return error instanceof StudioRequestError ? json({ error: error.message }, error.status) : unavailable();
  } finally {
    signal.removeEventListener("abort", abortListener);
  }
}
