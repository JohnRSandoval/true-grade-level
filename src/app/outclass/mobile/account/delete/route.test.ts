import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

const m = vi.hoisted(() => ({ session: vi.fn(), user: vi.fn(), remove: vi.fn(), revoke: vi.fn() }));
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassAuthOrigin: async () => "https://outclass.test", getOutclassHost: async () => false, getOutclassSession: m.session,
}));
vi.mock("@/lib/outclass/admin", () => ({ createOutclassAdminClient: () => ({ auth: { admin: { deleteUser: m.remove } } }) }));
vi.mock("@/lib/outclass/revoke-apple", () => ({ revokeAppleGrant: m.revoke }));

const request = (body: object) => POST(new NextRequest("https://outclass.test/outclass/mobile/account/delete", {
  method: "POST", body: JSON.stringify(body),
}));
const session = { status: "verified", accountId: "owner", isChild: false, supabase: { auth: { getUser: m.user } } };
beforeEach(() => {
  vi.resetAllMocks();
  m.session.mockResolvedValue(session);
  m.user.mockResolvedValue({ data: { user: { id: "owner", app_metadata: {}, identities: [] } } });
  m.remove.mockResolvedValue({ error: null });
});

it("requires confirmation and rejects any client-supplied account id", async () => {
  expect((await request({ confirm: false })).status).toBe(400);
  expect((await request({ confirm: true, account_id: "another" })).status).toBe(400);
  expect(m.remove).not.toHaveBeenCalled();
});
it("blocks managed-child sessions and mismatched identities", async () => {
  m.session.mockResolvedValueOnce({ ...session, isChild: true });
  expect((await request({ confirm: true })).status).toBe(403);
  m.user.mockResolvedValueOnce({ data: { user: { id: "someone-else" } } });
  expect((await request({ confirm: true })).status).toBe(401);
  expect(m.remove).not.toHaveBeenCalled();
});
it("deletes the verified account and surfaces database failures", async () => {
  m.remove.mockResolvedValueOnce({ error: {} });
  expect((await request({ confirm: true })).status).toBe(503);
  expect(await (await request({ confirm: true })).json()).toEqual({ deleted: true });
  expect(m.remove).toHaveBeenCalledWith("owner");
});
it("requires Apple authorization and revocation before deleting a linked account", async () => {
  m.user.mockResolvedValue({ data: { user: { id: "owner", identities: [{ provider: "apple", identity_data: { sub: "apple-id" } }], app_metadata: {} } } });
  expect((await request({ confirm: true })).status).toBe(409);
  m.revoke.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  expect((await request({ confirm: true, apple_code: "wrong" })).status).toBe(503);
  expect(m.remove).not.toHaveBeenCalled();
  expect((await request({ confirm: true, apple_code: "code" })).status).toBe(200);
  expect(m.revoke).toHaveBeenCalledWith("code", ["apple-id"], false);
});
