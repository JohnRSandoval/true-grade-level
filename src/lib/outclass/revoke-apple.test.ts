import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { revokeAppleGrant } from "./revoke-apple";

vi.mock("server-only", () => ({}));
const fetchApple = vi.fn();
function tokenResponse(sub: string) {
  const claims = Buffer.from(JSON.stringify({ iss: "https://appleid.apple.com", aud: "app.test", sub })).toString("base64url");
  return Response.json({ id_token: "header." + claims + ".signature", refresh_token: "grant" });
}
beforeEach(() => {
  fetchApple.mockReset();
  vi.stubGlobal("fetch", fetchApple);
  vi.stubEnv("OUTCLASS_APPLE_CLIENT_ID", "app.test");
  vi.stubEnv("OUTCLASS_APPLE_CLIENT_SECRET", "test-secret");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("revokes only the grant returned for the linked Apple subject", async () => {
  fetchApple.mockResolvedValueOnce(tokenResponse("different"));
  expect(await revokeAppleGrant("code", ["linked"])).toBe(false);
  expect(fetchApple).toHaveBeenCalledTimes(1);
  fetchApple.mockResolvedValueOnce(tokenResponse("linked")).mockResolvedValueOnce(new Response(null, { status: 200 }));
  expect(await revokeAppleGrant("fresh-code", ["linked"])).toBe(true);
  const [url, options] = fetchApple.mock.calls[2];
  expect(url).toBe("https://appleid.apple.com/auth/revoke");
  expect(options.body.get("token")).toBe("grant");
});
it("fails closed on expired credentials or an unsuccessful revocation", async () => {
  fetchApple.mockResolvedValueOnce(new Response(null, { status: 400 }));
  expect(await revokeAppleGrant("expired", ["linked"])).toBe(false);
  fetchApple.mockResolvedValueOnce(tokenResponse("linked")).mockResolvedValueOnce(new Response(null, { status: 503 }));
  expect(await revokeAppleGrant("fresh-code", ["linked"])).toBe(false);
});
