import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";

const session = vi.hoisted(() => vi.fn());
vi.mock("@/lib/outclass/auth", () => ({ getOutclassHost: () => false, getOutclassSession: session }));
const host = "www.meetoutclass.com";
async function frame(cookie: string, app = true, other = {}) {
  const request = new NextRequest("https://" + host + "/outclass/metrics" + (app ? "?app=1" : ""), {
    headers: { cookie, host, ...other },
  });
  const response = await GET(request);
  expect(response.headers.get("Cache-Control")).toContain("no-store");
  return response.text();
}

beforeEach(() => session.mockReset());
const auth = "oc_analytics=yes; outclass-auth.0=example";
it("requires explicit consent and respects global privacy control", async () => {
  for (const cookie of ["", "oc_analytics=no", "oc_analytics=y"]) expect(await frame(cookie,false)).toBe("");
  expect(await frame(auth,false,{"sec-gpc":"1"})).toBe("");
  expect(await frame(auth,false,{host:"preview.vercel.app"})).toBe("");
  expect(session).not.toHaveBeenCalled();
});
it("permits public pages but never signed-in features without a session", async () => {
  expect(await frame("oc_analytics=yes",false)).toContain("data-measure");
  expect(await frame("oc_analytics=yes")).toBe("");
});
it("excludes families, expired sessions and database errors", async () => {
  for (const mode of ["guardian","child"]) {
    session.mockResolvedValueOnce({status:"verified", mode});
    expect(await frame(auth,false)).toBe("");
  }
  session.mockResolvedValueOnce({status:"signed-out"});
  expect(await frame(auth)).toBe("");
  session.mockRejectedValueOnce(new Error("unavailable"));
  expect(await frame(auth)).toBe("");
});
it("admits only independent learners for protected features", async () => {
  for (const [school_status, parent_email, allow] of [["college", null, true], ["elementary", null, false], ["out_of_school", "guardian", false]] as const) {
    const result = {data:{school_status,parent_email}, error:null};
    const query = { maybeSingle: () => result };
    const database = { from: () => ({select: () => ({eq: () => query})}) };
    session.mockResolvedValueOnce({status:"verified",mode:"learner",learnerId:"private",database});
    expect((await frame(auth)).includes("data-measure")).toBe(allow);
  }
});
