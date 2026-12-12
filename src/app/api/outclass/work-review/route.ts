import type { NextRequest } from "next/server";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { canUseHostedStudioGrading } from "@/lib/outclass/studio/grader";
import { maxLessonImageChars, maxLessonPhotos, workReviewRequest } from "@/lib/outclass/work-review/contract";
import { canReviewWork } from "@/lib/outclass/work-review/policy";
import { buildPhotoLesson, buildPhotoLessonSet, cleanPhoto, reviewWork } from "@/lib/outclass/work-review/reviewer";

export const maxDuration = 55;
const singleLimit = 2_820_000;
// Leave room for the note and JSON while staying below the platform body cap.
const limit = 4_000_000;
const tooLarge = { error: "Crop the photos or send fewer pages at a time." };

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
    if (size > limit) { await reader.cancel(); return "oversize" as const; }
    chunks.push(value);
  }
  const body: unknown = JSON.parse(Buffer.concat(chunks).toString());
  if (body && typeof body === "object" && "images" in body) {
    if (!Array.isArray(body.images) || body.images.length > maxLessonPhotos) return null;
    const chars = body.images.reduce((sum, value) => sum + (typeof value === "string" ? value.length : 0), 0);
    if (chars > maxLessonImageChars) return "oversize" as const;
  } else if (size > singleLimit || Number(request.headers.get("content-length")) > singleLimit) {
    return "oversize" as const;
  }
  return workReviewRequest.safeParse(body).data;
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
    if (Number(request.headers.get("content-length")) > limit) return reply(tooLarge, 413);
    const db = createOutclassAdminClient();
    if (!db || !process.env.OPENAI_API_KEY) return reply({ error: "Photo review is temporarily unavailable." }, 503);
    const profile = await db.from("outclass_profiles").select("school_status,parent_email,guardian_verified_at,account_role")
      .eq("user_id", learner).maybeSingle();
    if (profile.error) throw profile.error;
    if (!canReviewWork(profile.data, session.isChild)) return reply(restricted, 403);
    const input = await readInput(request).catch(() => null);
    if (input === "oversize") return reply(tooLarge, 413);
    if (!input) return reply({ error: "Choose one photo for review or up to five for a lesson, then confirm sharing." }, 400);
    const question = input.question ?? "";
    if (!canUseHostedStudioGrading(profile.data, question))
      return reply({ error: "Remove personal details, contact information and links before sharing." }, 400);
    const skill = input.skill_node_id && await db.from("outclass_skill_nodes").select("title").eq("id", input.skill_node_id).maybeSingle();
    if (skill && skill.error) throw skill.error;
    if (skill && !skill.data) return reply({ error: "That skill is no longer available." }, 404);
    const quota = await db.rpc("outclass_take_generation_request", { learner_id: learner });
    if (quota.error) throw quota.error;
    if (!quota.data) return reply({ error: "Take a short break and try again in a minute." }, 429);
    // Decode serially to bound pixel memory. Nothing reaches the model until
    // every page has been checked, oriented and stripped of metadata.
    const photos: string[] = [];
    for (const data of "images" in input ? input.images : [input.image]) {
      signal.throwIfAborted();
      const cleaned = await cleanPhoto(data);
      if (!cleaned) return reply({ error: "images" in input
        ? "Replace photo " + (photos.length + 1) + " with a clear JPEG and try again."
        : "Choose a clear photo and crop to one complete problem." }, 400);
      photos.push(cleaned);
    }
    const topic = skill ? skill.data?.title ?? null : null;
    if (input.mode === "lesson") {
      const { data, error } = await db.from("outclass_skill_nodes").select("slug,id,title");
      if (error) throw error;
      const slugs = data.map(n => n.slug);
      if ("images" in input) {
        const set = await buildPhotoLessonSet(photos, topic, question, signal, slugs);
        if (!set) return reply({ error: "Otto couldn’t group these pages reliably. Add a note about the topics or try a smaller set." }, 422);
        if (!set.lessons.length) return reply({
          error: "Otto couldn’t read a learning task on these pages. Retake the photos in good light and crop to the work.",
          unreadablePages: set.unreadablePages,
        }, 422);
        const lessons = set.lessons.map(group => ({
          ...group, matchedSkill: data.find(n => n.slug === group.lesson.skill_slug),
        }));
        return reply({ lessons, unreadablePages: set.unreadablePages });
      }
      const lesson = await buildPhotoLesson(photos[0], topic, question, signal, slugs);
      if (!lesson) return reply({ error: "Otto couldn’t identify a clear topic. Crop to a few questions and add a note about the topic." }, 422);
      const matchedSkill = data.find(n => n.slug === lesson.skill_slug);
      return reply({ lesson, matchedSkill });
    }
    const review = await reviewWork(photos[0], topic, question, signal);
    if (!review) return reply({ error: "Otto couldn’t check those steps reliably. Add the original problem and try again." }, 422);
    return reply({ review });
  } catch (error) {
    const timeout = signal.aborted || (error instanceof Error && error.name === "APIConnectionTimeoutError");
    return timeout ? reply({ error: "Photo review timed out. Try again with fewer pages or a tighter crop." }, 504)
      : reply({ error: "Otto couldn’t review your work. Please try again later." }, 503);
  }
}
