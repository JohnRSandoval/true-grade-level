import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession, outclassAuthRedirect } from "@/lib/outclass/auth";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { verifyGuardianPin } from "@/lib/outclass/family";
import { guardianOnboardingDestination, guardianPinSchema, readManagedLearnerForm } from "@/lib/outclass/family-forms";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";

const unlockResponse = z.discriminatedUnion("status", [
  z.object({ status: z.literal("attempt"), pin_hash: z.string(), lock_token: z.uuid() }),
  z.object({ status: z.literal("rate_limited") }),
  z.object({ status: z.literal("unavailable") }),
]);

async function invalidateGuardianNavigation(brandedHost: boolean) {
  // A visible mode transition must also invalidate cached back/forward guardian pages.
  (await cookies()).set("outclass-family-navigation", randomUUID(), {
    path: outclassPath("/", brandedHost), httpOnly: true, sameSite: "lax",
    secure: process.env.NODE_ENV === "production", maxAge: 60,
  });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return new Response("Invalid request origin", { status: 403 });
  }

  const brandedHost = await getOutclassHost();
  const destination = outclassPath("/guardian", brandedHost);
  const notice = (value: string, child?: string | null) => outclassAuthRedirect(destination + "?" + new URLSearchParams({
    notice: value, ...(child && { child }),
  }));
  const viewer = await getOutclassSession(brandedHost);
  if (viewer.status === "signed-out") return outclassAuthRedirect(outclassLoginPath(brandedHost, "/guardian"));
  if (viewer.status !== "verified") return new Response("Guardian dashboard unavailable", { status: 503 });
  if (viewer.mode === "learner") return outclassAuthRedirect(outclassPath(
    viewer.learnerId ? "/dashboard" : guardianOnboardingDestination, brandedHost));

  const form = await request.formData().catch(() => null);
  if (!form) return notice("invalid_profile");
  const db = createOutclassAdminClient();
  const accountSession = z.uuid().safeParse(viewer.claims.session_id).data;
  if (!db || !accountSession) return notice("failed");
  const account = { guardian_id: viewer.accountId, account_session: accountSession };
  const action = form.get("action");

  if (viewer.mode === "child") {
    if (action !== "unlock") return outclassAuthRedirect(destination);
    const pin = guardianPinSchema.safeParse(form.get("pin")).data;
    if (!pin) return notice("pin_wrong");
    const started = await db.rpc("outclass_take_guardian_unlock_attempt", account);
    const attempt = unlockResponse.safeParse(started.data).data;
    if (started.error || !attempt || attempt.status === "unavailable") return notice("failed");
    if (attempt.status === "rate_limited") return notice("rate_limited");
    if (!await verifyGuardianPin(pin, attempt.pin_hash)) return notice("pin_wrong");
    const unlocked = await db.rpc("outclass_unlock_family_session", { ...account, token: attempt.lock_token });
    if (unlocked.error || !unlocked.data) return notice("failed");
    await invalidateGuardianNavigation(brandedHost);
    return outclassAuthRedirect(destination);
  }

  if (action === "switch") {
    const child = z.uuid().safeParse(form.get("childId")).data;
    if (!child) return notice("missing");
    const result = await db.rpc("outclass_switch_family_child", { ...account, child_id: child });
    if (result.error) return notice("failed", child);
    if (!result.data) return notice("missing");
    await invalidateGuardianNavigation(brandedHost);
    return outclassAuthRedirect(outclassPath("/dashboard", brandedHost));
  }
  if (action !== "save") return outclassAuthRedirect(destination);

  const child = readManagedLearnerForm(form);
  if (!child || form.get("consent") !== "on") return notice("invalid_profile", child?.childId);
  const subjects = await getOutclassSubjects();
  if (child.subjects.some(id => !subjects.some(subject => subject.id === id))) return notice("invalid_profile", child.childId);
  const result = await db.rpc("outclass_save_child_profile", {
    ...account, child_id: child.childId, name: child.name, avatar: child.avatar, grade: child.grade,
    goal: child.goal, subjects: child.subjects, daily_target: child.dailyTarget, child_under_13: child.age === "under_13",
    consent_available: outclassEnrollment().guardian, draft_id: child.draftId,
  });
  if (result.error || !result.data) return notice("failed", child.childId);
  const savedId = z.uuid().safeParse(result.data).data;
  return savedId ? notice("saved", savedId) : notice(result.data, child.childId);
}
