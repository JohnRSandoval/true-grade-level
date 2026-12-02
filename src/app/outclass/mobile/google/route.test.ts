import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";
const start = vi.hoisted(() => vi.fn());
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassHost: async () => false, getOutclassAuthOrigin: async () => "https://outclass.test",
  getOutclassAuthClient: async () => ({ auth: { signInWithOAuth: start } }),
}));
vi.mock("@/lib/outclass/enrollment", () => ({ outclassEnrollment: () => ({ google: true }) }));
function request(fields: Record<string, string>) {
  return new NextRequest("https://outclass.test/outclass/mobile/google", { method: "POST", body: new URLSearchParams(fields) });
}
beforeEach(() => { start.mockReset().mockResolvedValue({ data: { url: "https://accounts.google.com/" }, error: null }); });
it("opens Google for a returning learner without collecting age again", async () => {
  expect((await POST(request({ mode: "login" }))).status).toBe(200);
  expect(start).toHaveBeenCalledOnce();
});
it("requires eligibility on signup and accepts older eligible clients", async () => {
  expect((await POST(request({ mode: "signup" }))).status).toBe(400);
  expect(start).not.toHaveBeenCalled();
  expect((await POST(request({ age: "13_plus" }))).status).toBe(200);
});
