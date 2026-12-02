import { randomBytes, randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost, outclassAuthRedirect } from "@/lib/outclass/auth";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { resolveOutclassFamily } from "@/lib/outclass/family";
import { guardianEmailSchema, guardianTokenHash, saveGuardianRequest } from "@/lib/outclass/guardian";
import { outclassAuthFlowUrl, outclassPath } from "@/lib/outclass/routing";

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return new Response("Invalid request origin", { status: 403 });
  }

  const brandedHost = await getOutclassHost();
  const notice = (code: string) => outclassAuthRedirect(outclassPath("/onboarding", brandedHost) + "?" + new URLSearchParams({ notice: code }));
  const form = await request.formData().catch(() => null);
  const email = guardianEmailSchema.safeParse(form?.get("email")).data;
  if (!email) return notice("guardian_failed");
  if (!outclassEnrollment().guardian) return notice("guardian_unavailable");

  const db = createOutclassAdminClient();
  const auth = await getOutclassAuthClient(brandedHost);
  if (!db || !auth) return notice("guardian_unavailable");
  const claims = await auth.auth.getClaims();
  const learner = claims.error ? undefined : claims.data?.claims;
  if (learner) {
    const family = await resolveOutclassFamily(learner);
    if (!family) return notice("family_unavailable");
    if (family.mode === "guardian") return outclassAuthRedirect(outclassPath("/guardian", brandedHost));
    if (family.mode === "child") return outclassAuthRedirect(outclassPath("/dashboard", brandedHost));
  }
  if (typeof learner?.email === "string" && learner.email.toLowerCase() === email) return notice("guardian_different_email");

  const requestId = randomUUID();
  const consent = randomBytes(32).toString("base64url");
  const stored = await db.rpc("outclass_request_guardian_consent", {
    request_id: requestId,
    request_hash: guardianTokenHash(consent),
    guardian_email: email,
    existing_learner: learner?.sub ?? null,
  });
  if (stored.error) return notice("guardian_failed");
  if (!stored.data) return notice("guardian_rate_limited");

  const approval = outclassAuthFlowUrl("/onboarding/guardian/verify", origin, brandedHost);
  approval.searchParams.set("consent", consent);
  const sent = await auth.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: approval.toString(), data: { outclass_guardian_request: true } },
  });
  if (sent.error) return notice("guardian_failed");

  await saveGuardianRequest(brandedHost, requestId);
  return notice("guardian_sent");
}
