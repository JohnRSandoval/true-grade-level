import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
const stubs = vi.hoisted(() => ({ verify: vi.fn(), origin: vi.fn(), enrollment: vi.fn() }));
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassHost: async () => false, getOutclassAuthOrigin: stubs.origin,
  getOutclassAuthClient: async () => ({ auth: { signInWithIdToken: stubs.verify } }),
}));
vi.mock("@/lib/outclass/enrollment", () => ({ outclassEnrollment: stubs.enrollment }));
const nonce = "a".repeat(64);
function request(mode: string, age?: string) {
  return new NextRequest("https://outclass.test/mobile/apple", { method: "POST",
    body: new URLSearchParams({ token: "sample-identity-token", nonce, mode, ...(age && { age }) }) });
}
beforeEach(() => {
  vi.resetAllMocks();
  stubs.origin.mockResolvedValue("https://outclass.test");
  stubs.enrollment.mockReturnValue({ apple: true });
  stubs.verify.mockResolvedValue({ data: { session: {} }, error: null });
});
describe("native Apple authentication", () => {
  it("verifies a returning account through Supabase without an age declaration", async () => {
    expect(await (await POST(request("login"))).json()).toEqual({ verified: true });
    expect(stubs.verify).toHaveBeenCalledWith({ provider: "apple", token: "sample-identity-token", nonce });
  });
  it("requires completed eligibility for signup", async () => {
    expect((await POST(request("signup"))).status).toBe(400);
    expect(stubs.verify).not.toHaveBeenCalled();
    expect((await POST(request("signup", "13_plus"))).status).toBe(200);
  });
  it("keeps a disabled provider closed", async () => {
    stubs.enrollment.mockReturnValue({ apple: false });
    expect((await POST(request("login"))).status).toBe(503);
    expect(stubs.verify).not.toHaveBeenCalled();
  });
  it("requires a verified session from the provider", async () => {
    stubs.verify.mockResolvedValue({ data: { session: null }, error: {} });
    expect((await POST(request("login"))).status).toBe(400);
  });
});
