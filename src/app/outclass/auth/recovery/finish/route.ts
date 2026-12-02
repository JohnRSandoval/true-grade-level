import type { NextRequest } from "next/server";
import {
  clearOutclassRecovery,
  getOutclassAuthClient,
  getOutclassAuthOrigin,
  getOutclassHost,
  hasOutclassRecovery,
  outclassAuthRedirect,
} from "@/lib/outclass/auth";
import { outclassPath } from "@/lib/outclass/routing";

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return new Response("Invalid request origin", { status: 403 });
  }
  const brandedHost = await getOutclassHost();
  const retry = (notice: string) => outclassAuthRedirect(outclassPath("/auth/recovery", brandedHost) + "?" + new URLSearchParams({ notice }));
  const supabase = await getOutclassAuthClient(brandedHost);
  const claims = await supabase?.auth.getClaims();
  if (!supabase || claims?.error || !(await hasOutclassRecovery(brandedHost, claims?.data?.claims.session_id))) return retry("callback");

  const form = await request.formData().catch(() => null);
  const password = form?.get("password");
  if (typeof password !== "string" || password.length < 8 || password.length > 128) return retry("password_failed");
  const updated = await supabase.auth.updateUser({ password });
  if (updated.error) return retry("password_failed");
  await clearOutclassRecovery(brandedHost);
  await supabase.auth.signOut({ scope: "local" });
  return outclassAuthRedirect(outclassPath("/login?notice=password_updated", brandedHost));
}
