import "server-only";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { createOutclassAdminClient } from "./admin";
import { canUseOutclassLearning, type GuardianState } from "./onboarding";
import { outclassPath } from "./routing";

const requestCookieName = "outclass-guardian-request";
const requestLifetimeSeconds = 24 * 60 * 60;
export const guardianTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const guardianEmailSchema = z.string().trim().max(254).email().toLowerCase();
export const emailTokenHashSchema = z.string().regex(/^[A-Za-z0-9_-]{32,128}$/);

export async function learnerHasOutclassAccess(learner: string) {
  const db = createOutclassAdminClient();
  if (!db) return false;
  const profile = await db.from("outclass_profiles").select("school_status,parent_email,guardian_verified_at")
    .eq("user_id", learner).maybeSingle();
  return !profile.error && canUseOutclassLearning(profile.data);
}

export function guardianTokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function saveGuardianRequest(brandedHost: boolean, id: string) {
  (await cookies()).set(requestCookieName, id, {
    path: outclassPath("/onboarding", brandedHost),
    httpOnly: true, sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: requestLifetimeSeconds,
  });
}

export async function readGuardianRequestState(learner: string | null): Promise<GuardianState> {
  const id = z.uuid().safeParse((await cookies()).get(requestCookieName)?.value).data;
  if (!id) return "none";
  const db = createOutclassAdminClient();
  if (!db) return "none";
  const pending = await db.from("outclass_guardian_requests").select("learner_id,approved_at")
    .eq("id", id).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (!pending.data || pending.data.learner_id !== learner) return "none";
  return pending.data.approved_at ? "approved" : "pending";
}
