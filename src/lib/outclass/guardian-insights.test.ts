import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { guardianInsightsAccess } from "./guardian-insights";
const stubs = vi.hoisted(() => ({ session: vi.fn(), admin: vi.fn(), eq: vi.fn(), owned: vi.fn() }));
vi.mock("./auth", () => ({ getOutclassHost: async () => false, getOutclassSession: stubs.session }));
vi.mock("./admin", () => ({ createOutclassAdminClient: stubs.admin }));
vi.mock("server-only", () => ({}));
const child = "602f7173-179e-4e74-a2f8-4bd885fd8167";
const request = () => new NextRequest("https://outclass.test/mobile/guardian?child=" + child);
beforeEach(() => {
  vi.resetAllMocks();
  const query = { eq: stubs.eq, maybeSingle: stubs.owned };
  stubs.eq.mockReturnValue(query);
  stubs.session.mockResolvedValue({ status: "verified", mode: "guardian", accountId: "guardian", supabase: { from: () => ({ select: () => query }) } });
  stubs.admin.mockReturnValue({});
});
it("scopes history and mastery reads to a child owned by the signed-in guardian", async () => {
  stubs.owned.mockResolvedValue({ data: { id: child } });
  expect(await guardianInsightsAccess(request())).toEqual({ child, db: {} });
  expect(stubs.eq).toHaveBeenCalledWith("id", child);
  expect(stubs.eq).toHaveBeenCalledWith("guardian_user_id", "guardian");
});
it("requires guardian mode", async () => {
  stubs.session.mockResolvedValue({ status: "verified", mode: "child" });
  expect(await guardianInsightsAccess(request())).toMatchObject({ status: 403 });
  expect(stubs.admin).not.toHaveBeenCalled();
});
it("returns no learner data when the guardian has no matching profile", async () => {
  stubs.owned.mockResolvedValue({ data: null });
  expect(await guardianInsightsAccess(request())).toMatchObject({ status: 404 });
  expect(stubs.admin).not.toHaveBeenCalled();
});
