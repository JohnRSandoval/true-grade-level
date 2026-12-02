import type { NextRequest } from "next/server";
import { getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost } from "@/lib/outclass/auth";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { outclassAuthFlowUrl } from "@/lib/outclass/routing";

const codePattern = /^[a-zA-Z0-9_-]{1,256}$/;
const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

// The system browser returns only a short-lived code. The verifier cookie stays in URLSession.
export function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code") ?? "";
  const callback = new URL("outclass-native://auth/complete");
  if (codePattern.test(code)) callback.searchParams.set("code", code);
  return new Response(null, { status: 303, headers: { ...headers, Location: callback.href } });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return new Response(null, { status: 403, headers });
  const host = await getOutclassHost();
  const auth = await getOutclassAuthClient(host);
  if (!auth || !outclassEnrollment().google) return Response.json({ error: "Google sign-in is unavailable." }, { status: 503, headers });
  const form = await request.formData().catch(() => null);
  const code = form?.get("code");
  if (typeof code === "string" && codePattern.test(code)) {
    const { error } = await auth.auth.exchangeCodeForSession(code);
    return Response.json(error ? { error: "Sign-in expired. Please try again." } : { verified: true }, { status: error ? 401 : 200, headers });
  }
  if (form?.get("mode") !== "login" && form?.get("age") !== "13_plus") return new Response(null, { status: 400, headers });
  const { data, error } = await auth.auth.signInWithOAuth({
    provider: "google", options: { redirectTo: outclassAuthFlowUrl("/mobile/google", origin, host).href, skipBrowserRedirect: true },
  });
  return Response.json(error || !data.url ? { error: "Google sign-in is unavailable." } : { url: data.url },
    { status: error || !data.url ? 503 : 200, headers });
}
