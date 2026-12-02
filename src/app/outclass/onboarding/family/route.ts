import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession, outclassAuthRedirect } from "@/lib/outclass/auth";
import { hashGuardianPin } from "@/lib/outclass/family";
import { guardianOnboardingDestination, guardianPinSchema } from "@/lib/outclass/family-forms";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return new Response("Invalid request origin", { status: 403 });
  }

  const brandedHost = await getOutclassHost();
  const setup = outclassPath(guardianOnboardingDestination, brandedHost);
  const guardian = () => outclassAuthRedirect(outclassPath("/guardian", brandedHost));
  const notice = (value: string) => outclassAuthRedirect(setup + "&" + new URLSearchParams({ notice: value }));
  const session = await getOutclassSession(brandedHost);
  if (session.status === "signed-out") return outclassAuthRedirect(outclassLoginPath(brandedHost, guardianOnboardingDestination));
  if (session.status !== "verified") return notice("family_unavailable");
  if (session.mode === "guardian") return guardian();
  if (session.mode === "child") return outclassAuthRedirect(outclassPath("/dashboard", brandedHost));

  const form = await request.formData().catch(() => null);
  if (form?.get("adult") !== "on") return notice("adult_required");
  const pin = guardianPinSchema.safeParse(form.get("pin")).data;
  if (!pin || form.get("confirmPin") !== pin) return notice("pin_invalid");

  const db = createOutclassAdminClient();
  const accountSession = z.uuid().safeParse(session.claims.session_id).data;
  if (!db || !accountSession) return notice("family_unavailable");
  const result = await db.rpc("outclass_save_guardian_account", {
    guardian_id: session.accountId, account_session: accountSession, pin_hash: await hashGuardianPin(pin),
  });
  return !result.error && result.data ? guardian() : notice("guardian_account_failed");
}
