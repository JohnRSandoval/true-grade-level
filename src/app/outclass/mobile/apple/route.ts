import type { NextRequest } from "next/server";
import { z } from "zod";
import { getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost } from "@/lib/outclass/auth";
import { outclassEnrollment } from "@/lib/outclass/enrollment";

const headers = { "Cache-Control": "private, no-store" };
const credentials = z.object({
  token: z.string().min(1).max(8192), nonce: z.string().min(32).max(128),
  mode: z.enum(["login", "signup"]), age: z.string().nullable(),
});

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return new Response(null, { status: 403, headers });
  if (!outclassEnrollment().apple) return Response.json({ error: "Apple sign-in is unavailable." }, { status: 503, headers });
  const form = await request.formData().catch(() => null);
  const input = form && credentials.safeParse({ token: form.get("token"), nonce: form.get("nonce"), mode: form.get("mode"), age: form.get("age") }).data;
  if (!input || (input.mode === "signup" && input.age !== "13_plus")) {
    return Response.json({ error: "Complete account setup before continuing." }, { status: 400, headers });
  }
  const auth = await getOutclassAuthClient(await getOutclassHost());
  if (!auth) return Response.json({ error: "Account access is unavailable." }, { status: 503, headers });
  const { data, error } = await auth.auth.signInWithIdToken({ provider: "apple", token: input.token, nonce: input.nonce });
  if (error || !data.session) return Response.json({ error: "Apple could not verify this sign-in. Please try again." }, { status: 400, headers });
  return Response.json({ verified: true }, { headers });
}
