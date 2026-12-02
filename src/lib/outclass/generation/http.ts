import type { NextRequest } from "next/server";
import type { ZodType } from "zod";
import { getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost } from "../auth";
import { createOutclassAdminClient } from "../admin";
import { learnerHasOutclassAccess } from "../guardian";
import { createGenerationProvider } from "./provider";
import { GenerationError } from "./service";

export function generationRoute<Input>(
  schema: ZodType<Input>,
  generate: (
    db: NonNullable<ReturnType<typeof createOutclassAdminClient>>,
    learner: string,
    input: Input,
    provider: ReturnType<typeof createGenerationProvider>,
  ) => Promise<unknown>,
) {
  return async (request: NextRequest): Promise<Response> => {
    const send = (value: unknown, status: number, headers: Record<string, string> = {}) =>
      Response.json(value, { status, headers: { ...headers, "Cache-Control": "private, no-store" } });

    const auth = await getOutclassAuthClient(await getOutclassHost());
    const authorization = request.headers.get("authorization");
    const token = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if (authorization && !token) return send({ error: "Invalid authorization." }, 401);
    if (!auth) return send({ error: "Outclass authentication is unavailable." }, 503);

    if (!token) {
      const origin = await getOutclassAuthOrigin();
      if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
        return send({ error: "Invalid request origin." }, 403);
      }
    }

    const verified = await auth.auth.getClaims(token);
    const learner = verified.data?.claims.sub;
    if (verified.error || !learner) return send({ error: "Sign in to Outclass." }, 401);

    const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (contentType !== "application/json") {
      return send({ error: "Use application/json." }, 415);
    }
    const input = schema.safeParse(await request.json().catch(() => null));
    if (!input.success) return send({ error: "Invalid generation request." }, 400);

    const db = createOutclassAdminClient();
    if (!db) return send({ error: "Outclass generation is unavailable." }, 503);
    if (!(await learnerHasOutclassAccess(learner))) return send({ error: "Finish Outclass setup before generating content." }, 403);

    try {
      const permitted = await db.rpc("outclass_take_generation_request", { learner_id: learner });
      if (permitted.error) throw permitted.error;
      if (!permitted.data) return send({ error: "Too many requests. Try again shortly." }, 429, { "Retry-After": "60" });
      return send(await generate(db, learner, input.data, createGenerationProvider()), 200);
    } catch (error) {
      return error instanceof GenerationError
        ? send({ error: error.message }, error.status)
        : send({ error: "Outclass generation is temporarily unavailable." }, 503);
    }
  };
}
