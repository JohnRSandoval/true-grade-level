import type { CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { getOutclassAuthOrigin, getOutclassHost } from "@/lib/outclass/auth";
import { createOutclassAuthClient } from "@/lib/outclass/auth-client";

type CookieWrite = Parameters<NonNullable<CookieMethodsServer["setAll"]>>[0][number];

const setupSchema = z.strictObject({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(8).max(128),
  accessToken: z.string().min(20).max(8192).regex(/^[A-Za-z0-9_.-]+$/),
  refreshToken: z.string().min(8).max(512).regex(/^[A-Za-z0-9_-]+$/),
});

function reply(body: object, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return reply({ message: "Invalid request origin." }, 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return reply({ message: "Invalid password setup request." }, 415);
  }
  if (Number(request.headers.get("content-length")) > 12_000) return reply({ message: "Password setup request is too large." }, 413);
  const input = setupSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply({ message: "Check your email address and password." }, 400);

  const store = await cookies();
  const staged = new Map<string, CookieWrite>();
  const supabase = createOutclassAuthClient(await getOutclassHost(), {
    getAll() {
      const all = new Map(store.getAll().map(cookie => [cookie.name, cookie]));
      staged.forEach(cookie => all.set(cookie.name, cookie));
      return [...all.values()];
    },
    setAll(values) {
      values.forEach(cookie => staged.set(cookie.name, cookie));
    },
  });
  if (!supabase) return reply({ message: "Password setup is temporarily unavailable." }, 503);

  const { email, password, accessToken, refreshToken } = input.data;
  const expired = () => reply({ message: "Open your latest invitation or password reset link and try again." }, 401);
  const verified = await supabase.auth.getUser(accessToken);
  const user = verified.data.user;
  if (verified.error || !user?.email_confirmed_at) return expired();
  if (user.email?.toLowerCase() !== email) return reply({ message: "Enter the email address that received this link." }, 403);

  const refreshed = await supabase.auth.refreshSession({ refresh_token: refreshToken });
  const session = refreshed.data.session;
  if (refreshed.error || !session || session.user.id !== user.id) return expired();

  const updated = await supabase.auth.updateUser({ password });
  if (updated.error) {
    return reply({
      message: "Choose a different password with at least 8 characters.",
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
    }, 422);
  }

  staged.forEach(({ name, value, options }) => store.set(name, value, options));
  return reply({}, 200);
}
