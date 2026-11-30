import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

const COOKIE = "tgl_pilot_owner";
const OWNER_TOKEN = /^[A-Za-z0-9_-]{43}$/;

export async function getPilotOwnerToken(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token && OWNER_TOKEN.test(token) ? token : null;
}

export function generateOwnerToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashOwner(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function getPilotOwner(): Promise<string | null> {
  const token = await getPilotOwnerToken();
  return token ? hashOwner(token) : null;
}

export function setPilotOwner(response: NextResponse, token: string, request: Request) {
  response.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname),
    maxAge: 60 * 24 * 60 * 60,
    path: "/",
  });
}
