import "server-only";

import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { createOutclassAdminClient } from "./admin";
import { canUseOutclassLearning } from "./onboarding";

type FamilyClaims = { sub: string; session_id?: unknown };
export type OutclassFamilyContext =
  | { mode: "learner"; learnerId: string; canLearn: boolean }
  | { mode: "guardian"; learnerId: null; canLearn: false }
  | { mode: "child"; learnerId: string; canLearn: true };

const sessionIdSchema = z.uuid();
const familyContextSchema = z.object({
  mode: z.enum(["learner", "guardian", "child"]),
  learner_id: z.uuid().nullable(),
  school_status: z.enum(["elementary", "elementary_school", "middle_school", "high_school", "college", "out_of_school"]).nullable(),
  parent_email: z.string().nullable(),
  guardian_verified_at: z.string().nullable(),
});

export async function resolveOutclassFamily(claims: FamilyClaims): Promise<OutclassFamilyContext | null> {
  const db = createOutclassAdminClient();
  const sessionId = sessionIdSchema.safeParse(claims.session_id).data;
  if (!db || !sessionId) return null;

  const result = await db.rpc("outclass_get_family_context", { account_id: claims.sub, account_session: sessionId });
  if (result.error?.code === "PGRST202" || result.error?.code === "42883") {
    // A code preview can use a database that has yet to install family accounts.
    const legacy = await db.from("outclass_profiles").select("school_status,parent_email,guardian_verified_at")
      .eq("user_id", claims.sub).maybeSingle();
    return legacy.error ? null : { mode: "learner", learnerId: claims.sub, canLearn: canUseOutclassLearning(legacy.data) };
  }
  if (result.error) return null;

  const context = familyContextSchema.safeParse(result.data).data;
  if (!context) return null;
  if (context.mode === "guardian") return { mode: "guardian", learnerId: null, canLearn: false };
  if (!context.learner_id) return null;
  if (context.mode === "child") return { mode: "child", learnerId: context.learner_id, canLearn: true };
  if (context.learner_id !== claims.sub) return null;
  const school_status = context.school_status === "elementary_school" ? "elementary" : context.school_status;
  return { mode: "learner", learnerId: claims.sub, canLearn: canUseOutclassLearning({ ...context, school_status }) };
}

const derivePinKey = promisify(scrypt);

export async function hashGuardianPin(pin: string) {
  const salt = randomBytes(16);
  const digest = await derivePinKey(pin, salt, 32) as Buffer;
  return `scrypt:${salt.toString("hex")}:${digest.toString("hex")}`;
}

export async function verifyGuardianPin(pin: string, verifier: string) {
  const match = /^scrypt:([0-9a-f]{32}):([0-9a-f]{64})$/.exec(verifier);
  if (!match) return false;
  const digest = Buffer.from(match[2], "hex");
  const candidate = await derivePinKey(pin, Buffer.from(match[1], "hex"), digest.length) as Buffer;
  return timingSafeEqual(candidate, digest);
}
