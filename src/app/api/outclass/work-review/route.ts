import type { NextRequest } from "next/server";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { canUseHostedStudioGrading } from "@/lib/outclass/studio/grader";
import { workReviewRequest } from "@/lib/outclass/work-review/contract";
import { canReviewWork } from "@/lib/outclass/work-review/policy";
import { buildPhotoLesson, cleanPhoto, reviewWork } from "@/lib/outclass/work-review/reviewer";

export const maxDuration = 55;
const limit = 2_820_000;

function reply(value: object, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "private, no-store",
    ...(status === 429 && { "Retry-After": "60" }) } });
}

async function readInput(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  return workReviewRequest.safeParse(JSON.parse(Buffer.concat(chunks).toString())).data;
}

export async function POST(request: NextRequest) {
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(48_000)]);
  try {
    const origin = await getOutclassAuthOrigin();
    if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return reply({ error: "Invalid request origin." }, 403);
    const session = await getOutclassSession(await getOutclassHost());
    if (session.status === "unavailable") return reply({ error: "Your profile is unavailable." }, 503);
    if (session.status !== "verified") return reply({ error: "Sign in to review your work." }, 401);
    const learner = session.learnerId;
    const restricted = { error: "Photo review is unavailable for this learner." };
    if (!learner || session.isChild) return reply(restricted, 403);
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
      return reply({ error: "Choose a photo in the review tool." }, 415);
    if (Number(request.headers.get("content-length")) > limit) return reply({ error: "Crop to one problem and try again." }, 413);
    const db = createOutclassAdminClient();
    if (!db || !process.env.OPENAI_API_KEY) return reply({ error: "Photo review is temporarily unavailable." }, 503);
    const profile = await db.from("outclass_profiles").select("school_status,parent_email,guardian_verified_at,account_role")
      .eq("user_id", learner).maybeSingle();
    if (profile.error) throw profile.error;
    if (!canReviewWork(profile.data, session.isChild)) return reply(restricted, 403);
    const input = await readInput(request).catch(() => null);
    if (!input) return reply({ error: "Choose one cropped image and confirm that it can be shared for review." }, 400);
    const question = input.question ?? "";
    if (!canUseHostedStudioGrading(profile.data, question))
      return reply({ error: "Remove personal details, contact information and links before sharing." }, 400);
    const skill = input.skill_node_id && await db.from("outclass_skill_nodes").select("title").eq("id", input.skill_node_id).maybeSingle();
    if (skill && skill.error) throw skill.error;
    if (skill && !skill.data) return reply({ error: "That skill is no longer available." }, 404);
    const quota = await db.rpc("outclass_take_generation_request", { learner_id: learner });
    if (quota.error) throw quota.error;
    if (!quota.data) return reply({ error: "Take a short break and try again in a minute." }, 429);
    const photo = await cleanPhoto(input.image);
    if (!photo) return reply({ error: "Choose a clear photo and crop to one complete problem." }, 400);
    const topic = skill ? skill.data?.title ?? null : null;
    if (input.mode === "lesson") {
      const { data, error } = await db.from("outclass_skill_nodes").select("slug,id,title");
      if (error) throw error;
      const lesson = await buildPhotoLesson(photo, topic, question, signal, data.map(n => n.slug));
      if (!lesson) return reply({ error: "Otto couldn’t identify a clear topic. Crop to a few questions and add a note about the topic." }, 422);
      const matchedSkill = data.find(n => n.slug === lesson.skill_slug);
      return reply({ lesson, matchedSkill });
    }
    const review = await reviewWork(photo, topic, question, signal);
    if (!review) return reply({ error: "Otto couldn’t check those steps reliably. Add the original problem and try again." }, 422);
    return reply({ review });
  } catch {
    return reply({ error: signal.aborted ? "Photo review timed out. Please try again." : "Otto couldn’t review this photo. Please try again later." }, signal.aborted ? 504 : 503);
  }
}
