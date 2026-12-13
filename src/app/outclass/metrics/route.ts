import type { NextRequest } from "next/server";
import { getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { measurementId, metricsCookie } from "@/lib/outclass/analytics";
import { needsGuardian } from "@/lib/outclass/onboarding";

async function allowed(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0] ?? "";
  if (!measurementId(host) || request.cookies.get(metricsCookie)?.value !== "yes"
    || request.headers.get("sec-gpc") === "1") return false;
  const signedIn = request.cookies.getAll().some(({ name }) => /^outclass-auth(?:\.\d+)?$/.test(name));
  if (!signedIn) return !request.nextUrl.searchParams.has("app");
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status !== "verified" || session.mode !== "learner") return false;
  const { data, error } = await session.database.from("outclass_profiles")
    .select("parent_email,school_status,guardian_verified_at").eq("user_id", session.accountId).maybeSingle();
  if (error || data?.parent_email || data?.guardian_verified_at || (data && needsGuardian(data.school_status, null))) return false;
  return !request.nextUrl.searchParams.has("app") || !!session.learnerId;
}

// Only a blank document. No Google scripts run on the page containing a student's work.
// This route sits under /outclass so even path-scoped family session cookies reach the gate.
export async function GET(request: NextRequest) {
  const enabled = await allowed(request).catch(() => false);
  return new Response(enabled ? '<!doctype html><html lang="en" data-measure="yes"><head><title>Outclass</title></head><body></body></html>' : "", {
    headers: {
      "Content-Type": "text/html; charset=utf-8", "Referrer-Policy": "no-referrer",
      "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "X-Frame-Options": "SAMEORIGIN",
    },
  });
}
