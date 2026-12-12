import type { NextRequest } from "next/server";
import type { ZodType } from "zod";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "../auth";
import { createOutclassAdminClient } from "../admin";
import { createGenerationProvider } from "./provider";
import { GenerationError } from "./service";

// Reject large chunked bodies before decoding the JSON, even without a
// Content-Length header. Chat can contain several compressed photos.
async function readJson(request: NextRequest, limit: number) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if ((size += value.length) > limit) {
      await reader.cancel();
      return "oversize";
    }
    chunks.push(value);
  }
  return { value: JSON.parse(Buffer.concat(chunks).toString()) as unknown };
}

export function generationRoute<Input>(
  schema: ZodType<Input>,
  generate: (
    db: NonNullable<ReturnType<typeof createOutclassAdminClient>>,
    learner: string,
    input: Input,
    provider: ReturnType<typeof createGenerationProvider>,
    managed: boolean,
  ) => Promise<unknown>,
  instructions?: string,
  signal?: AbortSignal,
  maxBytes = 256_000,
) {
  return async (request: NextRequest): Promise<Response> => {
    const send = (value: unknown, status: number, headers: Record<string, string> = {}) =>
      Response.json(value, { status, headers: { ...headers, "Cache-Control": "private, no-store" } });

    const authorization = request.headers.get("authorization");
    const token = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if (authorization && !token) return send({ error: "Invalid authorization." }, 401);

    if (!token) {
      const origin = await getOutclassAuthOrigin();
      if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
        return send({ error: "Invalid request origin." }, 403);
      }
    }

    const session = await getOutclassSession(await getOutclassHost(), token);
    if (session.status === "unavailable") return send({ error: "Outclass authentication is unavailable." }, 503);
    if (session.status === "signed-out") return send({ error: "Sign in to Outclass." }, 401);
    const learner = session.learnerId;
    if (!learner) return send({ error: "Open a learner profile before generating content." }, 403);

    const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (contentType !== "application/json") {
      return send({ error: "Use application/json." }, 415);
    }
    const body = Number(request.headers.get("content-length")) > maxBytes
      ? "oversize" : await readJson(request, maxBytes).catch(() => null);
    if (body === "oversize") return send({ error: "That message is too large. Try a shorter question or fewer photos." }, 413);
    const input = schema.safeParse(body?.value);
    if (!input.success) return send({ error: "Invalid generation request." }, 400);

    const db = createOutclassAdminClient();
    if (!db) return send({ error: "Outclass generation is unavailable." }, 503);

    try {
      signal?.throwIfAborted();
      const permitted = await db.rpc("outclass_take_generation_request", { learner_id: learner });
      if (permitted.error) throw permitted.error;
      if (!permitted.data) return send({ error: "Too many requests. Try again shortly." }, 429, { "Retry-After": "60" });
      return send(await generate(db, learner, input.data, createGenerationProvider(instructions, signal), session.isChild), 200);
    } catch (error) {
      return error instanceof GenerationError
        ? send({ error: error.message }, error.status)
        : send({ error: "Outclass generation is temporarily unavailable." }, 503);
    }
  };
}
