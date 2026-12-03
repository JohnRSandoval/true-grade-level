import type { NextRequest } from "next/server";
import { sprintIdSchema } from "@/lib/sprint/contract";
import {
  getOutclassAuthClient,
  getOutclassAuthOrigin,
  getOutclassHost,
  outclassAuthRedirect,
  outclassSignedInDestination,
  saveOutclassAuthReturn,
} from "@/lib/outclass/auth";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { readAcquisition } from "@/lib/outclass/attribution";
import { guardianEmailSchema } from "@/lib/outclass/guardian";
import { outclassAuthFlowUrl, outclassPath, safeOutclassDestination } from "@/lib/outclass/routing";
import {
  completeSprintImport, keepSprintSignup, ownedSprintBaseline, readSprintProfile, sprintOnboardingPath,
} from "@/lib/outclass/sprint-import";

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

  if (mode !== "login" && mode !== "signup" && mode !== "recover") return new Response("Invalid sign-in action", { status: 400 });
  const importId = mode === "signup" ? sprintIdSchema.safeParse(form.get("sprintImport")).data : undefined;
  const next = importId ? sprintOnboardingPath(importId) : safeOutclassDestination(form.get("next"));
  const page = outclassPath(mode === "signup" ? "/onboarding" : mode === "recover" ? "/auth/recovery" : "/login", brandedHost);
  const guardian = mode === "signup" && next === "/onboarding?role=guardian";
  const notice = (notice: string) => outclassAuthRedirect(importId ? outclassPath(sprintOnboardingPath(importId, notice), brandedHost) : page + "?" + new URLSearchParams({
    next, notice, ...(guardian && { role: "guardian" }),
  }));
  if (!supabase) return notice("config");

  const callback = outclassAuthFlowUrl("/auth/callback", origin, brandedHost);
  const enrollment = outclassEnrollment();
  const email = guardianEmailSchema.safeParse(form.get("email")).data;

  if (mode === "recover") {
    if (!email) return notice("credentials");
    if (!enrollment.publicEmail) return notice("email_unavailable");
    const recovery = outclassAuthFlowUrl("/auth/email-link", origin, brandedHost);
    recovery.searchParams.set("flow", "recovery");
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: recovery.href });
    return notice("recovery_sent");
  }
  if (mode === "signup" && form.get("age") !== "13_plus") return notice("guardian_required");
  if (guardian && form.get("adult") !== "on") return notice("adult_required");
  const importProfile = importId ? readSprintProfile(form) : null;
  if (typeof importProfile === "string") return notice(importProfile);
  if (importId && (!importProfile || !await ownedSprintBaseline(importId))) return notice("sprint_unavailable");
  const sprintDraft = importId && importProfile
    ? { id: importId, profile: importProfile, email: null, startedAt: Date.now() } : null;

  if (form.get("provider") === "google") {
    if (form.get("age") !== "13_plus") return notice("guardian_required");
    if (!enrollment.google) return notice("google");
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
    if (error || !data.url) return notice("google");

    if (sprintDraft) await keepSprintSignup(brandedHost, sprintDraft);
    await saveOutclassAuthReturn(brandedHost, next);
    return outclassAuthRedirect(data.url);
  }

  const password = form.get("password");
  if (!email || typeof password !== "string" || !password || password.length > 128) {
    return notice("credentials");
  }

  if (mode === "signup") {
    if (!enrollment.publicEmail) return notice("email_unavailable");
    if (password.length < 8) return notice("password");

    const confirmation = outclassAuthFlowUrl("/auth/email-link", origin, brandedHost);
    confirmation.searchParams.set("flow", "email");
    const acquisition = readAcquisition(form.get("acquisition")) ?? { landing_path: "/outclass/onboarding" };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: confirmation.href, data: { outclass_acquisition: acquisition, ...(guardian && { outclass_guardian_attested: true }) } },
    });
    if (error) return notice("signup");
    if (!data.session) {
      if (sprintDraft) await keepSprintSignup(brandedHost, { ...sprintDraft, email });
      await saveOutclassAuthReturn(brandedHost, next);
      return notice("confirm");
    }
    if (sprintDraft) {
      const problem = await completeSprintImport(supabase, { ...sprintDraft, email }, true);
      return problem ? notice(problem) : outclassAuthRedirect(outclassPath("/dashboard?tab=map&imported=1", brandedHost));
    }
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return notice("credentials");
  }

  return outclassAuthRedirect(outclassPath(await outclassSignedInDestination(supabase, next), brandedHost));
}
