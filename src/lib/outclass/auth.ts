import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createOutclassAdminClient } from "./admin";
import { createOutclassAuthClient } from "./auth-client";
import { resolveOutclassFamily } from "./family";
import { guardianOnboardingDestination } from "./family-forms";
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

export async function outclassSignedInDestination(supabase: AuthClient, next: string) {
  const { data, error } = await supabase.auth.getClaims();
  const family = !error && data?.claims.sub ? await resolveOutclassFamily(data.claims) : null;
  const onboarding = next === "/onboarding" || next.startsWith("/onboarding?");
  if (family?.mode === "guardian") return "/guardian";
  if (family?.mode === "learner" && !family.canLearn && next === "/guardian") return guardianOnboardingDestination;
  if (onboarding) return family?.mode === "child" ? "/dashboard" : next;
  return family?.canLearn ? next : "/onboarding";
}

export async function getOutclassSession(brandedHost: boolean, token?: string) {
  const supabase = await getOutclassAuthClient(brandedHost);
  if (!supabase) return { status: "unavailable" as const };
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims.sub) return { status: "signed-out" as const };
  const family = await resolveOutclassFamily(data.claims);
  if (!family) return { status: "unavailable" as const };
  const isChild = family.mode === "child";
  const database = isChild ? createOutclassAdminClient() : supabase;
  if (!database) return { status: "unavailable" as const };
  return {
    status: "verified" as const,
    accountId: data.claims.sub,
    learnerId: family.canLearn ? family.learnerId : null,
    claims: data.claims,
    mode: family.mode,
    isChild,
    database,
    supabase,
  };
}

export async function requireOutclassAccount(next: string) {
  const brandedHost = await getOutclassHost();
  const session = await getOutclassSession(brandedHost);
  if (session.status !== "verified") redirect(outclassLoginPath(brandedHost, next));
  if (session.mode === "guardian") redirect(outclassPath("/guardian", brandedHost));
  if (!session.learnerId) redirect(outclassPath("/onboarding", brandedHost));
  return { ...session, brandedHost, learnerId: session.learnerId };
}
