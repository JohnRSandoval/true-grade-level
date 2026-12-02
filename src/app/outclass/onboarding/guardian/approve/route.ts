import type { CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, outclassAuthRedirect } from "@/lib/outclass/auth";
import { createOutclassAuthClient } from "@/lib/outclass/auth-client";
import { emailTokenHashSchema, guardianTokenHash, guardianTokenSchema } from "@/lib/outclass/guardian";
import { outclassPath } from "@/lib/outclass/routing";

type StagedCookies = Parameters<NonNullable<CookieMethodsServer["setAll"]>>[0];

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return new Response("Invalid request origin", { status: 403 });
  }

  const brandedHost = await getOutclassHost();
  const status = (value: string) => outclassAuthRedirect(outclassPath("/onboarding/guardian/verify", brandedHost) + "?" + new URLSearchParams({ status: value }));
  const form = await request.formData().catch(() => null);
  const consent = guardianTokenSchema.safeParse(form?.get("consent")).data;
  const token = emailTokenHashSchema.safeParse(form?.get("emailToken")).data;
  if (!consent || !token) return status("invalid");

  const db = createOutclassAdminClient();
  if (!db) return status("invalid");
  const tokenHash = guardianTokenHash(consent);
  const pending = await db.from("outclass_guardian_requests").select("learner_id,parent_email")
    .eq("token_hash", tokenHash).gt("expires_at", new Date().toISOString()).is("approved_at", null).maybeSingle();
  if (!pending.data || pending.error) return status("invalid");

  const store = await cookies();
  const staged: StagedCookies = [];
  const auth = createOutclassAuthClient(brandedHost, {
    getAll: () => store.getAll(),
    setAll: (values) => { staged.push(...values); },
  });
  if (!auth) return status("invalid");
  const proof = await auth.auth.verifyOtp({ token_hash: token, type: "email" });
  const parent = proof.data.user;
  if (proof.error || !parent?.email_confirmed_at || parent.email?.toLowerCase() !== pending.data.parent_email) {
    return status("invalid");
  }

  const accepted = await db.rpc("outclass_approve_guardian_consent", { request_hash: tokenHash, guardian_user: parent.id });
  if (accepted.error || !accepted.data) return status("invalid");
  if (pending.data.learner_id) return status("approved");

  // Only a parent-managed account signs in on this device. Approval for an
  // existing learner leaves the guardian's own browser session untouched.
  staged.forEach(({ name, value, options }) => store.set(name, value, options));
  return outclassAuthRedirect(outclassPath("/onboarding?notice=guardian_approved", brandedHost));
}
