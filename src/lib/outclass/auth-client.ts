import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import type { Database } from "./types";

function authConfig() {
  const url = process.env.NEXT_PUBLIC_OUTCLASS_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_OUTCLASS_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export function isOutclassAuthConfigured() {
  return authConfig() !== null;
}

export function createOutclassAuthClient(brandedHost: boolean, cookies: CookieMethodsServer) {
  const config = authConfig();
  if (!config) return null;

  return createServerClient<Database>(config.url, config.key, {
    cookies,
    cookieOptions: {
      name: "outclass-auth",
      path: brandedHost ? "/" : "/outclass",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    },
  });
}
