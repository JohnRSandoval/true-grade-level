import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export function createOutclassAdminClient() {
  const sharedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const url = process.env.NEXT_PUBLIC_OUTCLASS_SUPABASE_URL || sharedUrl;
  const sharedKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const key = process.env.OUTCLASS_SUPABASE_SECRET_KEY || (url === sharedUrl ? sharedKey : undefined);

  return url && key ? createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }) : null;
}
