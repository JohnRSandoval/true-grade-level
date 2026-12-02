import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createOutclassAuthClient } from "./auth-client";
import { canUseOutclassLearning } from "./onboarding";
import {
  isOutclassHost,
  outclassLoginPath,
  outclassPath,
  outclassRequestHostHeader,
  safeOutclassDestination,
} from "./routing";

const returnCookieName = "outclass-auth-return";
const recoveryCookieName = "outclass-auth-recovery";
type AuthClient = NonNullable<Awaited<ReturnType<typeof getOutclassAuthClient>>>;

function callbackCookieOptions(brandedHost: boolean) {
  return {
    path: outclassPath("/auth/callback", brandedHost),
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function saveOutclassAuthReturn(brandedHost: boolean, next: string) {
  (await cookies()).set(returnCookieName, next, { ...callbackCookieOptions(brandedHost), maxAge: 3600 });
}

export async function consumeOutclassAuthReturn(brandedHost: boolean) {
  const store = await cookies();
  const target = store.get(returnCookieName);
  if (target) store.set(returnCookieName, "", { ...callbackCookieOptions(brandedHost), maxAge: 0 });
  return safeOutclassDestination(target?.value);
}

export async function recordOutclassRecovery(brandedHost: boolean, session: unknown) {
  if (typeof session !== "string" || !session) return false;
  (await cookies()).set(recoveryCookieName, session, {
    ...callbackCookieOptions(brandedHost), path: outclassPath("/auth/recovery", brandedHost), maxAge: 600,
  });
  return true;
}

export async function hasOutclassRecovery(brandedHost: boolean, session: unknown) {
  return typeof session === "string" && (await cookies()).get(recoveryCookieName)?.value === session;
}

export async function clearOutclassRecovery(brandedHost: boolean) {
  (await cookies()).set(recoveryCookieName, "", {
    ...callbackCookieOptions(brandedHost), path: outclassPath("/auth/recovery", brandedHost), maxAge: 0,
  });
}

export async function getOutclassHost() {
  const requestHeaders = await headers();
  return isOutclassHost(requestHeaders.get(outclassRequestHostHeader) ?? requestHeaders.get("host"));
}

export async function getOutclassAuthOrigin(): Promise<string | null> {
  const requestHeaders = await headers();
  const host = requestHeaders.get(outclassRequestHostHeader) ?? requestHeaders.get("host");
  try {
    const origin = new URL(requestHeaders.get("origin") ?? "");
    if (!["http:", "https:"].includes(origin.protocol)) return null;
    return origin.host.toLowerCase() === host?.toLowerCase() ? origin.origin : null;
  } catch {
    return null;
  }
}

export function outclassAuthRedirect(location: string): Response {
  return new Response(null, {
    status: 303,
    headers: { Location: location, "Cache-Control": "private, no-store" },
  });
}

export async function getOutclassAuthClient(brandedHost: boolean) {
  const cookieStore = await cookies();
  return createOutclassAuthClient(brandedHost, {
    getAll: () => cookieStore.getAll(),
    setAll(values) {
      try {
        values.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
      } catch {
        // Server components can read cookies. The middleware persists refreshes.
      }
    },
  });
}

export async function outclassSignedInDestination(supabase: AuthClient, next: string, knownLearner?: string) {
  if (next === "/onboarding") return next;
  const learner = knownLearner ?? (await supabase.auth.getClaims()).data?.claims.sub;
  if (!learner) return "/onboarding";
  const profile = await supabase.from("outclass_profiles").select("school_status,parent_email,guardian_verified_at")
    .eq("user_id", learner).maybeSingle();
  return canUseOutclassLearning(profile.data) ? next : "/onboarding";
}

export async function requireOutclassAccount(next: string) {
  const brandedHost = await getOutclassHost();
  const supabase = await getOutclassAuthClient(brandedHost);
  if (!supabase) redirect(outclassLoginPath(brandedHost, next));

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) redirect(outclassLoginPath(brandedHost, next));
  if (next !== await outclassSignedInDestination(supabase, next, data.claims.sub)) {
    redirect(outclassPath("/onboarding", brandedHost));
  }

  return { supabase, claims: data.claims, brandedHost };
}
