import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

const fake = vi.hoisted(() => ({ family: vi.fn(), upsert: vi.fn(), claims: vi.fn() }));
vi.mock("@/lib/outclass/family", () => ({ resolveOutclassFamily: fake.family }));
vi.mock("@/lib/outclass/subject-store", () => ({ getOutclassSubjects: async () => [{ id: "math" }] }));
vi.mock("@/lib/outclass/import-priors", () => ({ getImportedPriors: vi.fn() }));
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassAuthOrigin: async () => "https://outclass.test",
  getOutclassHost: async () => false,
  outclassAuthRedirect: (Location: string) => new Response(null, { status: 303, headers: { Location } }),
  getOutclassAuthClient: async () => ({ auth: {
    getUser: async () => ({ data: { user: { id: "learner" } } }), getClaims: fake.claims,
  } }),
}));
vi.mock("@/lib/outclass/admin", () => ({
  createOutclassAdminClient: () => ({
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }), upsert: fake.upsert }),
  }),
}));

const id = "7177bb7d-04b4-48fe-85b5-b02fa9aa940f";
beforeEach(() => {
  vi.resetAllMocks();
  fake.claims.mockResolvedValue({ data: { claims: { sub: "learner" } } });
  fake.upsert.mockResolvedValue({ error: null });
  fake.family.mockResolvedValue({ mode: "learner", canLearn: false });
});
async function save(photos = id, age = "13_plus") {
  const body = new URLSearchParams({ schoolStatus: "high_school", currentGrade: "10", primaryGoal: "fill_gaps",
    focusSubjects: "math", duration: "15", age });
  const result = await POST(new NextRequest("https://outclass.test/outclass/onboarding/save?photos=" + photos,
    { method: "POST", body, headers: { "content-type": "application/x-www-form-urlencoded" } }));
  return result.headers.get("location");
}

it("returns a new eligible learner to the editor without saving photo references in the profile", async () => {
  expect(await save()).toBe("/outclass/work-review?mode=lesson&photos=" + id);
  expect(fake.upsert).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(fake.upsert.mock.calls)).not.toContain(id);
});
it("leaves ordinary onboarding and existing profile details intact", async () => {
  expect(await save("")).toBe("/outclass/diagnostic?duration=15");
  expect(await save("invalid")).toBe("/outclass/diagnostic?duration=15");
  fake.family.mockResolvedValue({ mode: "learner", canLearn: true });
  expect(await save()).toBe("/outclass/work-review?mode=lesson&photos=" + id);
  expect(fake.upsert).toHaveBeenCalledTimes(2);
});
it("keeps the handoff on recoverable failures and blocks restricted profiles", async () => {
  expect(await save(id, "under_13")).toContain("notice=invalid_profile&photos=" + id);
  fake.family.mockResolvedValue({ mode: "child", canLearn: true });
  expect(await save()).toBe("/outclass/dashboard");
  fake.family.mockResolvedValue({ mode: "guardian" });
  expect(await save()).toBe("/outclass/guardian");
  expect(fake.upsert).not.toHaveBeenCalled();
});
