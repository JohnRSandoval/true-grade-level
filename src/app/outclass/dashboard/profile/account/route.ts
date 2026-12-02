import type { NextRequest } from "next/server";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { createOutclassAuthClient } from "@/lib/outclass/auth-client";
import { hasOutclassPassword, maxDisplayNameLength, maxPasswordLength, newPasswordError } from "@/lib/outclass/profile";

function reply(body: { displayName: string | null } | { success: true } | { error: string }, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return reply({ error: "Invalid request origin." }, 403);
  }
  const brandedHost = await getOutclassHost();
  const session = await getOutclassSession(brandedHost);
  if (session.status === "unavailable") return reply({ error: "Outclass authentication is unavailable." }, 503);
  if (session.status === "signed-out") return reply({ error: "Sign in to update your account." }, 401);
  if (session.isChild || !session.learnerId) {
    return reply({ error: "Account settings are unavailable in this mode." }, 403);
  }
  const { supabase } = session;
  const verified = await supabase.auth.getUser();
  const user = verified?.data.user;
  if (verified.error || user?.id !== session.accountId) return reply({ error: "Sign in to update your account." }, 401);

  const form = await request.formData().catch(() => null);
  const action = form?.get("action");
  if (action === "display-name") {
    const rawName = form?.get("displayName");
    if (typeof rawName !== "string" || rawName.trim().length > maxDisplayNameLength || /[\u0000-\u001f\u007f]/.test(rawName)) {
      return reply({ error: "Enter a display name of up to 60 characters." }, 400);
    }
    const { data, error } = await supabase.from("outclass_profiles").update({ display_name: rawName.trim() || null })
      .eq("user_id", user.id).select("display_name").single();
    return error ? reply({ error: "Your display name couldn’t be saved. Try again." }, 503) : reply({ displayName: data.display_name });
  }

  if (action !== "password") return reply({ error: "Invalid account update." }, 400);
  if (!user.email || !hasOutclassPassword(user.app_metadata)) {
    return reply({ error: "Your sign-in provider manages your password." }, 403);
  }
  const current = form?.get("currentPassword");
  const password = form?.get("newPassword");
  const confirmation = form?.get("confirmPassword");
  if (typeof current !== "string" || current.length === 0 || current.length > maxPasswordLength
    || typeof password !== "string" || typeof confirmation !== "string") {
    return reply({ error: "Enter your current password and both copies of your new password." }, 400);
  }
  const validation = newPasswordError(password, confirmation);
  if (validation) return reply({ error: validation }, 400);
  if (current === password) return reply({ error: "Choose a password different from your current password." }, 400);

  // Verify the current credential separately so it is required even when the Auth project does not enforce it.
  // Keep the existing browser session and its assurance level when applying the change.
  const verification = createOutclassAuthClient(brandedHost, { getAll: () => [], setAll: () => {} });
  if (!verification) return reply({ error: "Password verification is unavailable. Try again." }, 503);
  const proof = await verification.auth.signInWithPassword({ email: user.email, password: current });
  if (proof.error?.status === 429) return reply({ error: "Too many attempts. Wait a moment and try again." }, 429);
  if (proof.error || !proof.data.session) return reply({ error: "Your current password couldn’t be verified." }, 400);

  try {
    if (proof.data.user?.id !== user.id) return reply({ error: "Your current password couldn’t be verified." }, 403);
    const { error } = await supabase.auth.updateUser({ password, current_password: current });
    if (error?.code === "reauthentication_needed") return reply({ error: "Sign in again before changing your password." }, 403);
    if (error) return reply({ error: "Your password couldn’t be changed. Choose a different password and try again." }, 400);
    return reply({ success: true });
  } finally {
    await verification.auth.signOut({ scope: "local" }).catch(() => undefined);
  }
}
