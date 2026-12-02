import type { NextRequest } from "next/server";
import {
  getOutclassAuthClient,
  getOutclassAuthOrigin,
  getOutclassHost,
  outclassAuthRedirect,
  saveOutclassAuthReturn,
} from "@/lib/outclass/auth";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { outclassPath, safeOutclassDestination } from "@/lib/outclass/routing";

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return new Response("Invalid request origin", { status: 403 });
  }

  const form = await request.formData().catch(() => null);
  if (!form) return new Response("Invalid form", { status: 400 });

  const brandedHost = await getOutclassHost();
  const supabase = await getOutclassAuthClient(brandedHost);
  const mode = form.get("mode");

  if (mode === "logout") {
    const result = await supabase?.auth.signOut({ scope: "local" });
    const destination = result?.error ? "/dashboard?notice=signout" : "/login";
    return outclassAuthRedirect(outclassPath(destination, brandedHost));
  }

  const next = safeOutclassDestination(form.get("next"));
  const page = outclassPath(mode === "signup" || mode === "guardian" ? "/onboarding" : "/login", brandedHost);
  const notice = (notice: string) => outclassAuthRedirect(page + "?" + new URLSearchParams({ next, notice }));
  if (!supabase) return notice("config");

  const callback = new URL(outclassPath("/auth/callback", brandedHost), origin).toString();
  const enrollment = outclassEnrollment();
  if (mode === "guardian") {
    if (!enrollment.guardian) return notice("guardian_unavailable");
    const address = form.get("email");
    if (typeof address !== "string" || address.length > 254 || !address.includes("@")) return notice("credentials");
    const { error } = await supabase.auth.signInWithOtp({
      email: address.trim(),
      options: { emailRedirectTo: callback },
    });
    if (error) return notice("guardian_failed");
    await saveOutclassAuthReturn(brandedHost, "/onboarding");
    return notice("guardian_sent");
  }
  if (mode === "signup" && form.get("age") !== "13_plus") return notice("guardian_required");

  if (form.get("provider") === "google") {
    if (!enrollment.google) return notice("google");
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback },
    });
    if (error || !data.url) return notice("google");

    await saveOutclassAuthReturn(brandedHost, next);
    return outclassAuthRedirect(data.url);
  }

  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    return notice("credentials");
  }

  if (mode === "signup") {
    if (!enrollment.publicEmail) return notice("email_unavailable");
    if (password.length < 8) return notice("password");

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: callback },
    });
    if (error) return notice("signup");
    if (!data.session) {
      await saveOutclassAuthReturn(brandedHost, next);
      return notice("confirm");
    }
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return notice("credentials");
  }

  return outclassAuthRedirect(outclassPath(next, brandedHost));
}
