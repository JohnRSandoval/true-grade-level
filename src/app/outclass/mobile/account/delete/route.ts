import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { revokeAppleGrant } from "@/lib/outclass/revoke-apple";

const input = z.strictObject({ confirm: z.literal(true), apple_code: z.string().min(1).max(4096).optional() });
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return reply({ error: "Invalid request origin." }, 403);
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply({ error: "Confirm account deletion to continue." }, 400);
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status === "unavailable") return reply({ error: "Account access is unavailable." }, 503);
  if (session.status !== "verified") return reply({ error: "Sign in to delete your account." }, 401);
  if (session.isChild) return reply({ error: "Return to your guardian account first." }, 403);
  const { data, error } = await session.supabase.auth.getUser();
  if (error || !data.user || data.user.id !== session.accountId) return reply({ error: "Sign in again to delete your account." }, 401);
  const admin = createOutclassAdminClient();
  if (!admin) return reply({ error: "Account deletion is currently unavailable." }, 503);
  const appleIDs = data.user.identities?.filter(i => i.provider === "apple").map(i => i.identity_data?.sub ?? i.id) ?? [];
  if (appleIDs.length || data.user.app_metadata.providers?.includes("apple")) {
    if (!parsed.data.apple_code) return reply({ apple_authorization_required: true }, 409);
    if (!await revokeAppleGrant(parsed.data.apple_code, appleIDs)) {
      return reply({ error: "Apple authorization could not be revoked. Please authorize with the same Apple account and retry." }, 503);
    }
  }
  // The auth FK cascades through the learner identities, family and learning records in one transaction.
  const removed = await admin.auth.admin.deleteUser(session.accountId);
  if (removed.error) return reply({ error: "The account could not be deleted. Please try again." }, 503);
  return reply({ deleted: true });
}
