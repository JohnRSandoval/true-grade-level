import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { speakText, transcribeAudio, type RecordingType } from "@/lib/outclass/otto-voice";
import { canUseHostedStudioGrading } from "@/lib/outclass/studio/grader";
import { canReviewWork } from "@/lib/outclass/work-review/policy";

export const maxDuration = 45;
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const recordingLimit = 4_000_000;
const textLimit = 12_000;
const speech = z.strictObject({ text: z.string().max(1600) });
const recording = z.enum(["audio/webm", "audio/mp4", "audio/ogg"]);
const unavailable = "Voice is temporarily unavailable. You can still use text.";

function error(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { ...headers,
    ...(status === 429 && { "Retry-After": "60" }) } });
}

async function eligibility(request: NextRequest) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return error("Invalid request origin.", 403);
  // A same-origin GET usually omits Origin. Require fetch metadata in that
  // case. Every POST must match the trusted host and protocol.
  if (request.method !== "GET" || request.headers.has("origin") || !site) {
    const origin = await getOutclassAuthOrigin();
    if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return error("Invalid request origin.", 403);
  }
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status === "unavailable") return error(unavailable, 503);
  if (session.status !== "verified") return error("Sign in to use voice.", 401);
  const learner = session.learnerId;
  const restricted = "Voice is unavailable for this learner.";
  if (!learner || session.isChild || session.mode === "guardian") return error(restricted, 403);
  const db = createOutclassAdminClient();
  if (!db) return error(unavailable, 503);
  const profile = await db.from("outclass_profiles").select("school_status,parent_email,guardian_verified_at,account_role")
    .eq("user_id", learner).maybeSingle();
  if (profile.error) return error(unavailable, 503);
  if (!canReviewWork(profile.data, session.isChild)) return error(restricted, 403);
  return { db, learner, profile: profile.data };
}

export async function GET(request: NextRequest) {
  const access = await eligibility(request).catch(() => null);
  return Response.json({ allowed: !!access && !(access instanceof Response) }, { headers });
}

async function readBody(request: NextRequest, limit: number, signal: AbortSignal) {
  if (Number(request.headers.get("content-length")) > limit) return null;
  const reader = request.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) { cancel(); return null; }
      chunks.push(value);
    }
    signal.throwIfAborted();
    return Buffer.concat(chunks, size);
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
}

function matchesContainer(data: Buffer, type: RecordingType) {
  if (data.length < 32) return false;
  switch (type) {
    case "audio/webm": return data.readUInt32BE(0) === 0x1a45dfa3 && data.subarray(0, 128).includes("webm");
    case "audio/mp4": return data.toString("latin1", 4, 8) === "ftyp";
    case "audio/ogg": return data.toString("latin1", 0, 4) === "OggS" && data[4] === 0;
  }
}

function cleanText(value: string) {
  return value.normalize("NFC").replace(/[\p{Cc}\p{Cs}\u200B\u202A-\u202E\u2066-\u2069]/gu, " ").replace(/\s+/gu, " ").trim();
}

export async function POST(request: NextRequest) {
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(35_000)]);
  try {
    const access = await eligibility(request);
    if (access instanceof Response) return access;
    if (!process.env.OPENAI_API_KEY) return error(unavailable, 503);
    const { learner, db, profile } = access;
    const mode = request.headers.get("x-outclass-voice");
    const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    let input: { bytes: Buffer; type: RecordingType } | { text: string };
    const privateInfo = "Leave out personal details, contact information and links.";
    if (mode === "transcribe") {
      if (request.headers.get("x-outclass-consent") !== "yes") return error("Confirm sharing your recording first.", 400);
      const type = recording.safeParse(contentType);
      if (!type.success) return error("Use a WebM, MP4 or Ogg audio recording.", 415);
      const bytes = await readBody(request, recordingLimit, signal);
      if (!bytes) return error("Use a shorter recording under 4 MB.", 413);
      if (!matchesContainer(bytes, type.data)) return error("Record your question again.", 400);
      input = { bytes, type: type.data };
    } else if (mode === "speak") {
      if (contentType !== "application/json") return error("Send a text reply to read aloud.", 415);
      const bytes = await readBody(request, textLimit, signal);
      if (!bytes) return error("Choose a shorter reply.", 413);
      let body: unknown;
      try { body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
      catch { return error("Choose a reply to read aloud.", 400); }
      const parsed = speech.safeParse(body);
      const text = parsed.success ? cleanText(parsed.data.text) : "";
      if (!text) return error("Choose a reply of up to 1,600 characters.", 400);
      if (!canUseHostedStudioGrading(profile, text)) return error(privateInfo, 400);
      input = { text };
    } else return error("Choose a voice action.", 400);

    const quota = await db.rpc("outclass_take_generation_request", { learner_id: learner });
    if (quota.error) return error(unavailable, 503);
    if (!quota.data) return error("Take a short break and try again in a minute.", 429);
    if ("text" in input) {
      const audio = await speakText(input.text, signal);
      return new Response(new Uint8Array(audio), { headers: { ...headers, "Content-Type": "audio/wav" } });
    }
    const text = cleanText(await transcribeAudio(input.bytes, input.type, signal));
    if (!text) return error("I couldn’t hear a question. Try again closer to the microphone.", 422);
    if (text.length > 2000) return error("Record a shorter question.", 422);
    if (!canUseHostedStudioGrading(profile, text)) return error(privateInfo, 422);
    return Response.json({ text }, { headers });
  } catch {
    return signal.aborted ? error("Voice took too long. Try a shorter message.", 504) : error(unavailable, 503);
  }
}
