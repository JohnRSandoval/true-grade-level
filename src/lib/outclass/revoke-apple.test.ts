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
it("uses the website Services ID, return URL and matching secret for a web grant", async () => {
  vi.stubEnv("NEXT_PUBLIC_OUTCLASS_APPLE_WEB_CLIENT_ID", "app.web");
  vi.stubEnv("NEXT_PUBLIC_OUTCLASS_APPLE_WEB_REDIRECT_URI", "https://web.test/outclass/login");
  vi.stubEnv("OUTCLASS_APPLE_WEB_CLIENT_SECRET", "web-secret");
  const claims = Buffer.from(JSON.stringify({ iss: "https://appleid.apple.com", aud: "app.web", sub: "linked" })).toString("base64url");
  fetchApple.mockResolvedValueOnce(Response.json({ id_token: "a." + claims + ".b", refresh_token: "grant" }))
    .mockResolvedValueOnce(new Response(null, { status: 200 }));
  expect(await revokeAppleGrant("web-code", ["linked"], true)).toBe(true);
  const fields = fetchApple.mock.calls[0][1].body;
  expect(Object.fromEntries(fields)).toMatchObject({ client_id: "app.web", client_secret: "web-secret", redirect_uri: "https://web.test/outclass/login" });
});

it("fails closed on expired credentials or an unsuccessful revocation", async () => {
  fetchApple.mockResolvedValueOnce(new Response(null, { status: 400 }));
  expect(await revokeAppleGrant("expired", ["linked"])).toBe(false);
  fetchApple.mockResolvedValueOnce(tokenResponse("linked")).mockResolvedValueOnce(new Response(null, { status: 503 }));
  expect(await revokeAppleGrant("fresh-code", ["linked"])).toBe(false);
});
