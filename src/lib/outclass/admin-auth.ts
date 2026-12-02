import "server-only";

import { getOutclassAuthClient, getOutclassHost } from "./auth";
import { resolveOutclassFamily } from "./family";

export async function getOutclassAdminAccess() {
  const allowlist = process.env.OUTCLASS_ADMIN_EMAILS?.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (!allowlist?.length) return null;

  const brandedHost = await getOutclassHost();
  const client = await getOutclassAuthClient(brandedHost);
  if (!client) return null;

  // Supabase Auth supplies the current, confirmed address. Client metadata and stale JWT
  // email claims are never used to decide founder access.
  const { data, error } = await client.auth.getUser();
  const user = data.user;
  if (error || !user?.email || !user.email_confirmed_at || !allowlist.includes(user.email.toLowerCase())) return null;

  const verified = await client.auth.getClaims();
  const claims = verified.data?.claims;
  if (verified.error || claims?.sub !== user.id) return null;
  const family = await resolveOutclassFamily(claims);
  if (!family || family.mode === "child") return null;
  return { userId: user.id, brandedHost };
}
