import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

const m = vi.hoisted(() => ({ session: vi.fn(), rpc: vi.fn(), from: vi.fn(), provider: vi.fn(), filter: vi.fn() }));
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassAuthOrigin: async () => "https://outclass.test", getOutclassHost: async () => false, getOutclassSession: m.session,
}));
vi.mock("@/lib/outclass/admin", () => ({ createOutclassAdminClient: () => ({ from: m.from, rpc: m.rpc }) }));
vi.mock("@/lib/outclass/generation/provider", () => ({ createGenerationProvider: () => m.provider }));
const request = (changes: object = {}) => POST(new NextRequest("https://outclass.test/api/outclass/companion", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
    skill_node_id: "80518a44-bb4b-47e7-ae18-da42e120af37", context: { stage: "example" },
    strengths: [{ subject: "engineering", grade: 10 }], turns: [{ role: "user", content: "How do these connect?" }], ...changes,
  }),
}));
let profile: { school_status: string; parent_email?: string };
beforeEach(() => {
  vi.resetAllMocks();
  profile = { school_status: "high_school" };
  m.session.mockResolvedValue({ status: "verified", learnerId: "active" });
  m.rpc.mockResolvedValue({ data: true });
  m.provider.mockResolvedValue({ reply: "Consider a bridge built from equal beams." });
  m.from.mockImplementation((table: string) => {
    const q = {
      select: () => q, eq: (key: string, value: string) => { m.filter(table, key, value); return q; }, order: () => q,
      limit: () => ({ data: [{ outclass_skill_nodes: { title: "Read a graph" } }] }),
      maybeSingle: () => ({ data: { title: "Unit rates", subject_id: "math" } }), single: () => ({ data: profile }),
    };
    return q;
  });
});
afterEach(() => vi.unstubAllEnvs());

it("requires the active learner and a bounded alternating conversation", async () => {
  expect((await request({ turns: [] })).status).toBe(400);
  expect((await request({ learner_id: "another" })).status).toBe(400);
  expect((await request({ turns: [{ role: "assistant", content: "hello" }] })).status).toBe(400);
  m.session.mockResolvedValue({ status: "verified", learnerId: null });
  expect((await request()).status).toBe(403);
  expect(m.provider).not.toHaveBeenCalled();
});
it("uses the active learner's mastery and keeps profile details out of the provider payload", async () => {
  const response = await request();
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toContain("no-store");
  expect(m.filter).toHaveBeenCalledWith("outclass_user_skill_states", "user_id", "active");
  expect(m.rpc).toHaveBeenCalledWith("outclass_take_generation_request", { learner_id: "active" });
  expect(m.provider.mock.calls[0][2]).toMatchObject({ skill: { title: "Unit rates" }, mastered_skills: [{ title: "Read a graph" }] });
  expect(JSON.stringify(m.provider.mock.calls[0][2])).not.toContain("high_school");
});
it("holds guardian-linked profiles until child chat is enabled and honors the generation quota", async () => {
  vi.stubEnv("OUTCLASS_COMPANION_CHILD_CHAT_ENABLED", "false");
  profile = { school_status: "high_school", parent_email: "guardian@example.test" };
  expect((await request()).status).toBe(403);
  m.rpc.mockResolvedValue({ data: false });
  expect((await request()).status).toBe(429);
  expect(m.provider).not.toHaveBeenCalled();
});

it("returns a JSON retry response when the provider stalls", async () => {
  vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "aabbccddeeff12345");
  vi.useFakeTimers();
  try {
    m.provider.mockImplementation(() => new Promise(() => {}));
    const result = request();
    await vi.advanceTimersByTimeAsync(13_500);
    const response = await result;
    expect(response.status).toBe(504);
    expect(response.headers.get("X-Outclass-Revision")).toBe("aabbccddeeff");
    expect(await response.json()).toEqual({ error: expect.stringContaining("Try") });
  } finally {
    vi.useRealTimers();
  }
});
