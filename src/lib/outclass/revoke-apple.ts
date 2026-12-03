import "server-only";
import { z } from "zod";

const tokens = z.object({ refresh_token: z.string().min(1), id_token: z.string().min(1) });

// The token set comes directly from Apple's authenticated code exchange.
export async function revokeAppleGrant(code: string, expectedSubjects: string[]) {
  const id = process.env.OUTCLASS_APPLE_CLIENT_ID;
  const secret = process.env.OUTCLASS_APPLE_CLIENT_SECRET;
  if (!id || !secret) return false;
  const post = (path: string, fields: Record<string, string>) =>
    fetch("https://appleid.apple.com/auth/" + path, {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
      body: new URLSearchParams({ client_id: id, client_secret: secret, ...fields }),
    });
  try {
    const response = await post("token", { grant_type: "authorization_code", code });
    if (!response.ok) return false;
    const result = tokens.safeParse(await response.json());
    if (!result.success) return false;
    const payload = JSON.parse(Buffer.from(result.data.id_token.split(".")[1], "base64url").toString());
    if (payload.iss !== "https://appleid.apple.com" || payload.aud !== id || !expectedSubjects.includes(payload.sub)) return false;
    return (await post("revoke", { token: result.data.refresh_token, token_type_hint: "refresh_token" })).ok;
  } catch { return false; }
}
