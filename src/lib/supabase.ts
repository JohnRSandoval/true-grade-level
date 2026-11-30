import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedServerClient: SupabaseClient | null = null;

export function getSupabaseServerClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url && !key && !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && process.env.VERCEL !== "1") return null;
  if (!url || !key) {
    throw new Error("Pilot persistence requires a Supabase URL and a server-side secret key.");
  }

  if (!cachedServerClient) {
    cachedServerClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return cachedServerClient;
}
