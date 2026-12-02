import type { NextRequest } from "next/server";
import {
  consumeOutclassAuthReturn,
  getOutclassAuthClient,
  getOutclassAuthOrigin,
  getOutclassHost,
  outclassAuthRedirect,
  outclassSignedInDestination,
  recordOutclassRecovery,
} from "@/lib/outclass/auth";
import { emailTokenHashSchema } from "@/lib/outclass/guardian";
import { outclassPath } from "@/lib/outclass/routing";
import { completeSprintImport, sprintImportFromPath, sprintOnboardingPath, takeSprintSignup } from "@/lib/outclass/sprint-import";

export async function GET(request: NextRequest) {
  return complete({
    code: request.nextUrl.searchParams.get("code"),
    token: request.nextUrl.searchParams.get("type") === "email" ? request.nextUrl.searchParams.get("token_hash") : null,
    recovery: request.nextUrl.searchParams.get("flow") === "recovery",
  });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return new Response("Invalid request origin", { status: 403 });
  }
  const form = await request.formData().catch(() => null);
  return complete({ code: null, token: form?.get("token_hash"), recovery: form?.get("flow") === "recovery" });
}

async function complete({ code, token, recovery }: { code: string | null; token: unknown; recovery: boolean }) {
  const brandedHost = await getOutclassHost();
  const next = recovery ? "/dashboard" : await consumeOutclassAuthReturn(brandedHost);
  const tokenHash = emailTokenHashSchema.safeParse(token).data;
  const supabase = await getOutclassAuthClient(brandedHost);

  let verified = false;
  if (supabase && code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    verified = !error;
  } else if (supabase && tokenHash) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: recovery ? "recovery" : "email" });
    verified = !error;
  }

  if (recovery) {
    const session = verified && supabase ? await supabase.auth.getClaims() : null;
    const valid = session?.data && await recordOutclassRecovery(brandedHost, session.data.claims.session_id);
    return outclassAuthRedirect(outclassPath("/auth/recovery" + (valid ? "" : "?notice=callback"), brandedHost));
  }

  const onboarding = next === "/onboarding" || next.startsWith("/onboarding?");
  const importId = sprintImportFromPath(next);
  if (importId && verified && supabase) {
    const draft = await takeSprintSignup(brandedHost, importId);
    if (draft) {
      const problem = await completeSprintImport(supabase, draft, true);
      return outclassAuthRedirect(outclassPath(problem ? sprintOnboardingPath(importId, problem)
        : "/dashboard?tab=map&imported=1", brandedHost));
    }
  }
  if (importId && !verified) return outclassAuthRedirect(outclassPath(sprintOnboardingPath(importId, "callback"), brandedHost));
  const location = verified && supabase
    ? outclassPath(await outclassSignedInDestination(supabase, next), brandedHost)
    : outclassPath(onboarding ? "/onboarding" : "/login", brandedHost)
      + "?" + new URLSearchParams({
        next, notice: "callback", ...(next === "/onboarding?role=guardian" && { role: "guardian" }),
      });

  return outclassAuthRedirect(location);
}
