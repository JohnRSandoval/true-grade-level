import "server-only";

import type { NextRequest } from "next/server";
import type { ZodType } from "zod";
import { getOutclassAuthOrigin } from "./auth";

export function outclassAdminJson(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } });
}

export async function readOutclassAdminJson<T>(request: NextRequest, schema: ZodType<T>) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return { error: outclassAdminJson({ error: "Open the admin portal and try again." }, 403) };
  }
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    return { error: outclassAdminJson({ error: "Use application/json." }, 415) };
  }
  if (Number(request.headers.get("content-length")) > 2048) {
    return { error: outclassAdminJson({ error: "This request is too large." }, 413) };
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  return parsed.success ? { data: parsed.data } : { error: outclassAdminJson({ error: "Check the request and try again." }, 400) };
}
