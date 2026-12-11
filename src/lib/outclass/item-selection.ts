import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getOutclassAdminCredentials } from "./admin";

const selectedIdsSchema = z.union([z.array(z.uuid()).min(1).max(2),
  z.tuple([z.literal("review-v2"), z.uuid()]),
  z.tuple([z.enum(["check-v2", "check-v3"])]).rest(z.union([z.uuid(), z.enum(["companion", "case0", "case1", "case2"])]))
    .refine(ids => ids.length === 5 && new Set(ids).size === 5)]);

function signature(learner: string, activity: string, encoded: string) {
  const credentials = getOutclassAdminCredentials();
  if (!credentials) return null;
  return createHmac("sha256", credentials.key)
    .update(JSON.stringify(["outclass-item-selection-1", learner, activity, encoded])).digest();
}

// Bind the chosen question IDs to the same learner and activity when grading.
export function sealOutclassSelection(learner: string, activity: string, itemIds: readonly string[]) {
  const encoded = Buffer.from(JSON.stringify(itemIds)).toString("base64url");
  const signed = signature(learner, activity, encoded);
  return signed ? encoded + "." + signed.toString("base64url") : null;
}

export function readOutclassSelection(learner: string, activity: string, token: unknown) {
  if (typeof token !== "string" || token.length > 750 || !/^[\w-]+\.[\w-]+$/.test(token)) return null;
  const [encoded, supplied] = token.split(".");
  const signed = signature(learner, activity, encoded);
  const provided = Buffer.from(supplied, "base64url");
  if (!signed || signed.length !== provided.length || !timingSafeEqual(signed, provided)) return null;

  try {
    return selectedIdsSchema.safeParse(JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"))).data ?? null;
  } catch {
    return null;
  }
}
