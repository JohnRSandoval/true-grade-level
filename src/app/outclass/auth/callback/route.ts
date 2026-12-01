import type { NextRequest } from "next/server";
import {
  consumeOutclassAuthReturn,
  getOutclassAuthClient,
  getOutclassHost,
  outclassAuthRedirect,
} from "@/lib/outclass/auth";
import { outclassPath } from "@/lib/outclass/routing";

export async function GET(request: NextRequest) {
  const brandedHost = await getOutclassHost();
  const search = request.nextUrl.searchParams;
  const next = await consumeOutclassAuthReturn(brandedHost);
  const code = search.get("code");
  const tokenHash = search.get("token_hash");
  const supabase = await getOutclassAuthClient(brandedHost);

  let verified = false;
  if (supabase && code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    verified = !error;
  } else if (supabase && tokenHash && search.get("type") === "email") {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" });
    verified = !error;
  }

  const location = verified
    ? outclassPath(next, brandedHost)
    : outclassPath(next === "/onboarding" ? next : "/login", brandedHost)
      + "?" + new URLSearchParams({ next, notice: "callback" });

  return outclassAuthRedirect(location);
}
