import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

const m = vi.hoisted(() => ({ session: vi.fn(), rpc: vi.fn(), from: vi.fn(), provider: vi.fn(), filter: vi.fn() }));
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassAuthOrigin: async () => "https://outclass.test", getOutclassHost: async () => false, getOutclassSession: m.session,
}));
vi.mock("@/lib/outclass/admin", () => ({ createOutclassAdminClient: () => ({ from: m.from, rpc: m.rpc }) }));
vi.mock("@/lib/outclass/generation/provider", () => ({ createGenerationProvider: () => m.provider }));
const request = (changes: object = {}, interactive = false) => POST(new NextRequest("https://outclass.test/api/outclass/companion", {
  method: "POST", headers: { "Content-Type": "application/json", ...(interactive && { "X-Outclass-Chat": "interactive" }) }, body: JSON.stringify({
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
    const data = table === "outclass_skill_nodes" ? [
      { id: "80518a44-bb4b-47e7-ae18-da42e120af37", title: "Unit rates", slug: "math-ratios", subject_id: "math", grade_equivalent: 7, prerequisite_ids: ["fraction"] },
      { id: "fraction", title: "Fractions", slug: "math-fractions", subject_id: "math", grade_equivalent: 6, prerequisite_ids: [] },
      { id: "chart", title: "Read a graph", slug: "math-linear-graphs", subject_id: "math", grade_equivalent: 8, prerequisite_ids: [] },
    ] : [
      { skill_node_id: "chart", status: "mastered", mastery_prob: 0.92 },
      { skill_node_id: "fraction", status: "gap", mastery_prob: 0.22 },
    ];
    const q = {
      data, select: () => q, eq: (key: string, value: string) => { m.filter(table, key, value); return q; }, order: () => q,
      neq: () => q, range: () => ({ data: [] }), limit: () => q, maybeSingle: () => ({ data: { completed_at: null, subject_scores_json: { math: { grade_equivalent: 6 } } } }),
      single: () => ({ data: profile }),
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
  const payload = m.provider.mock.calls[0][2];
  expect(payload).toMatchObject({ subject_placements: [{ subject: "math", grade: 6 }], blocking_gap: "Fractions" });
  expect(JSON.stringify(payload)).not.toMatch(/high_school|80518a44|engineering/);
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

it("provides a labeled study guide with no model answer when generation fails", async () => {
  m.provider.mockRejectedValueOnce(new Error("unavailable"));
  const response = await request();
  expect(await response.json()).toMatchObject({ source: "guide", reply: expect.stringContaining("Fractions") });
  m.provider.mockResolvedValueOnce({ reply: "" });
  const hint = await request({ context: { stage: "practice", material: "What is 12 / 4?" } });
  expect(await hint.json()).toMatchObject({ source: "guide", reply: expect.not.stringContaining("12 / 4") });
});

it("returns a validated chat interaction and keeps the text if the graph is unusable", async () => {
  const activity = { kind: "graph", title: "Cost", instruction: "Find the unit rate", curve: "linear",
    a: 2, b: 0, c: 0, xMin: 0, xMax: 6, step: 1, goalY: 4 };
  const reply = "Try **two** bags.";
  m.provider.mockResolvedValueOnce(JSON.stringify({ reply, activity, arbitrary: true }));
  expect(await (await request({}, true)).json()).toEqual({ reply, activity });
  expect(m.provider.mock.calls[0][1]).toBe("interactive_study_reply");
  m.provider.mockResolvedValueOnce({ reply, activity: { ...activity, step: 0 } });
  expect(await (await request({}, true)).json()).toEqual({ reply });
  m.provider.mockResolvedValueOnce({ reply, activity: null });
  expect(await (await request({}, true)).json()).toEqual({ reply });
});
