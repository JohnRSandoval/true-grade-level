import sharp from "sharp";
import { jpegPrefix } from "@/lib/outclass/work-review/contract";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

const m = vi.hoisted(() => ({ session: vi.fn(), rpc: vi.fn(), from: vi.fn(), provider: vi.fn(), filter: vi.fn() }));
vi.mock("server-only", () => ({}));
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
let profile: { school_status: string; parent_email?: string | null; guardian_verified_at?: null; account_role?: string; focus_subjects?: string[] };
beforeEach(() => {
  vi.resetAllMocks();
  profile = { school_status: "high_school", parent_email: null, guardian_verified_at: null, account_role: "learner", focus_subjects: ["math"] };
  m.session.mockResolvedValue({ status: "verified", learnerId: "active" });
  m.rpc.mockResolvedValue({ data: true });
  m.provider.mockResolvedValue({ reply: "Consider a bridge built from equal beams." });
  m.from.mockImplementation((table: string) => {
    const data = table === "outclass_skill_nodes" ? [
      { id: "80518a44-bb4b-47e7-ae18-da42e120af37", title: "Unit rates", slug: "math-ratios", subject_id: "math", grade_equivalent: 7, prerequisite_ids: ["fraction"] },
      { id: "fraction", title: "Fractions", slug: "math-fractions", subject_id: "math", grade_equivalent: 6, prerequisite_ids: [] },
      { id: "chart", title: "Read a graph", slug: "math-linear-graphs", subject_id: "math", grade_equivalent: 8, prerequisite_ids: [] },
      { id: "squares", title: "Interpret quadratic functions", slug: "math-quadratics", subject_id: "math", grade_equivalent: 7, prerequisite_ids: ["chart"] },
      { id: "story", title: "Read stories", slug: "reading-theme", subject_id: "reading", grade_equivalent: 6, prerequisite_ids: [] },
      { id: "view", title: "Compare narrators", slug: "reading-perspective", subject_id: "reading", grade_equivalent: 9, prerequisite_ids: ["story"] },
    ] : [
      { skill_node_id: "chart", status: "mastered", mastery_prob: 0.92 },
      { skill_node_id: "fraction", status: "gap", mastery_prob: 0.22 },
    ];
    const q = {
      data, select: () => q, eq: (key: string, value: string) => { m.filter(table, key, value); return q; }, order: () => q,
      lte: () => ({ data: [] }), neq: () => q, range: () => ({ data: [] }), limit: () => q, maybeSingle: () => table === "outclass_learning_paths" ? { data: null } : ({ data: { completed_at: null, subject_scores_json: { math: { grade_equivalent: 6 } } } }),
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

async function photo() {
  const jpeg = await sharp({ create: { width: 80, height: 100, channels: 3, background: "#eee" } })
    .withExif({ IFD0: { Artist: "private" } }).jpeg().toBuffer();
  return jpegPrefix + jpeg.toString("base64");
}

it("strips metadata and sends only the confirmed pages as image inputs", async () => {
  const image = await photo();
  const response = await request({ photos: { consent: true, images: [image, image] } }, true);
  expect(response.status).toBe(200);
  const [, , data, images] = m.provider.mock.calls[0];
  expect(data).toMatchObject({ attached_pages: 2 });
  expect(JSON.stringify(data)).not.toContain("base64");
  expect(images).toHaveLength(2);
  expect(images[0]).not.toBe(image);
  expect((await sharp(Buffer.from(images[0].slice(jpegPrefix.length), "base64")).metadata()).exif).toBeUndefined();
  expect(JSON.stringify(await response.json())).not.toContain("base64");
});

it("rejects malformed, unconfirmed, excessive and restricted photo requests before model access", async () => {
  const image = await photo();
  const photos = { consent: true, images: [image] };
  expect((await request({ photos })).status).toBe(400);
  for (const input of [{ ...photos, consent: false }, { ...photos, images: Array(6).fill(image) },
    { ...photos, images: [image, jpegPrefix + "/9j/AA=="] }]) {
    expect((await request({ photos: input }, true)).status).toBe(400);
  }
  expect((await request({ photos, turns: [{ role: "user", content: "Note from name@example.com" }] }, true)).status).toBe(400);
  expect((await request({ photos: { consent: true, images: ["x".repeat(4_210_000)] } }, true)).status).toBe(413);
  m.session.mockResolvedValueOnce({ status: "verified", learnerId: "active", isChild: true });
  expect((await request({ photos }, true)).status).toBe(403);
  vi.stubEnv("OUTCLASS_COMPANION_CHILD_CHAT_ENABLED", "true");
  profile.school_status = "middle_school";
  expect((await request({ photos }, true)).status).toBe(403);
  expect(m.provider).not.toHaveBeenCalled();
});

it("does not quietly substitute unrelated text if photo analysis fails", async () => {
  m.provider.mockRejectedValueOnce(new Error("private"));
  const result = await request({ photos: { consent: true, images: [await photo()] } }, true);
  expect(result.status).toBe(503);
  expect((await result.json()).error).toContain("photos");
});

it("builds a real editable preview from the chat topic and rejects invented goals", async () => {
  const turns = [{ role: "user", content: "I have an hour per week. Plan how to learn fractions." }];
  m.provider.mockResolvedValueOnce({ reply: "Try this plan.", plan: { goal_slug: "math-fractions", weekly_minutes: 60 } });
  const response = await request({ turns }, true);
  expect(await response.json()).toMatchObject({ reply: "Try this plan.", plan: {
    goal: { slug: "math-fractions", subject: "Math" }, weeklyMinutes: 60, saved: null, available: true,
  } });
  expect(m.provider.mock.calls[0][2].goal_catalog).toContainEqual(["math-fractions", "Fractions"]);
  expect(JSON.stringify(m.provider.mock.calls[0][2])).not.toMatch(/80518a44|learnerId/);
  m.provider.mockResolvedValueOnce({ reply: "I saved it", plan: { goal_slug: "made-up", weekly_minutes: 90 } });
  const unknown = await (await request({ make_plan: true }, true)).json();
  expect(unknown.plan).toBeUndefined();
  expect(unknown.reply).not.toContain("saved");
});

const topicQuestion = (content = "Find a topic I haven’t tried") => ({
  turns: [{ role: "user", content }], context: { stage: "map" }, skill_node_id: null,
});

it.each([
  { latest: 3, sprint: 10, full: 0, expected: "practice" },
  { latest: 3, sprint: 0, full: 9, expected: "check" },
  { latest: 10, sprint: 9, full: null, expected: "check" },
])("aligns chat plans with the path's subject assessment and sprint fallback ($latest, $full, $sprint)", async ({ latest, sprint, full, expected }) => {
  const from = m.from.getMockImplementation()!;
  m.from.mockImplementation((table: string) => {
    const q = from(table);
    if (table !== "outclass_diagnostic_sessions") return q;
    let duration = latest;
    q.eq = (key: string, value: number) => {
      if (key === "duration_minutes") duration = value;
      return q;
    };
    q.neq = () => { duration = 10; return q; };
    q.maybeSingle = () => ({ data: { duration_minutes: duration, completed_at: null,
      subject_scores_json: { reading: { grade_equivalent: duration === 3 ? sprint : full } } } });
    return q;
  });
  const result = await request({ ...topicQuestion(), topic_request: { kind: "plan", slug: "reading-theme" } }, true);
  expect(result.status).toBe(200);
  expect((await result.json()).plan.goal.steps[0].kind).toBe(expected);
  expect(m.provider).not.toHaveBeenCalled();
});

it("answers the map starter with actual untried choices, even when generation is down", async () => {
  const result = await request(topicQuestion(), true);
  expect(result.status).toBe(200);
  const { topics } = await result.json();
  expect(topics.choices).toEqual([
    { title: "Interpret quadratic functions", slug: "math-quadratics", reason: expect.stringContaining("Read a graph"), subject: "math", graph: true,
      game: { title: "Design a skate bowl", rounds: 3 } },
    { title: "Read stories", slug: "reading-theme", reason: expect.any(String), subject: "reading", graph: false,
      game: { title: expect.any(String), rounds: 3 } },
  ]);
  expect(JSON.stringify(topics)).not.toMatch(/80518a44|missedPrompts|learner|masteryProbability|prompt|correctIndex|retryRounds|explanation/);
  const reading = await (await request(topicQuestion("Suggest a new reading topic"), true)).json();
  expect(reading.topics.choices).toHaveLength(1);
  expect(reading.topics.choices[0].subject).toBe("reading");
  const more = await (await request({ ...topicQuestion(), topic_request: { kind: "browse", exclude: ["math-quadratics"] } }, true)).json();
  expect(more.topics.choices.map((c: { slug: string }) => c.slug)).toEqual(["reading-theme"]);
  expect(m.provider).not.toHaveBeenCalled();
});

it.each(["game", "graph", "plan", "lesson"])("launches the selected quadratic %s directly, with no text-only assistant turn", async kind => {
  const response = await request({ ...topicQuestion(), topic_request: { kind, slug: "math-quadratics" } }, true);
  expect(response.status).toBe(200);
  const { plan, activity, retryRounds, prediction } = await response.json();
  if (kind === "plan") expect(plan.goal.slug).toBe("math-quadratics");
  else expect(activity.kind).toEqual(kind);
  if (kind === "game") {
    expect(activity.rounds).toHaveLength(3);
    expect(retryRounds).toHaveLength(activity.rounds.length);
    expect(retryRounds[0].prompt).toContain("stage arch");
    expect(response.headers.get("cache-control")).toContain("no-store");
  } else expect(retryRounds).toBeUndefined();
  if (kind === "graph") {
    expect(activity.curve).toEqual("quadratic");
    expect(prediction).toMatchObject({ prompt: expect.stringContaining("parabola"), answer: 7 });
    expect(activity).not.toHaveProperty("prediction");
    expect(response.headers.get("cache-control")).toContain("no-store");
  } else expect(prediction).toBeUndefined();
  expect(m.provider).not.toHaveBeenCalled();
});

it("requires safe, existing targets and preserves ordinary chat, checks and photo messages", async () => {
  const topic_request = { kind: "graph", slug: "reading-theme" };
  expect((await request({ topic_request }, true)).status).toBe(400);
  expect((await request({ topic_request: { kind: "game", slug: "fake" } }, true)).status).toBe(404);
  expect((await request({ topic_request: { ...topic_request, prompt: "injected" } }, true)).status).toBe(400);
  expect((await request({ topic_request, make_plan: true }, true)).status).toBe(400);
  expect((await request({ topic_request }, false)).status).toBe(400);
  expect((await request({ topic_request, context: { stage: "practice" } }, true)).status).toBe(400);
  expect(m.provider).not.toHaveBeenCalled();
  await request(topicQuestion(), false);
  await request({ ...topicQuestion(), context: { stage: "practice" } }, true);
  await request({ ...topicQuestion(), photos: { consent: true, images: [await photo()] } }, true);
  expect(m.provider.mock.calls.map(call => call[1])).toEqual(["study_reply", "interactive_study_reply", "interactive_study_reply"]);
  expect(m.provider.mock.calls[2][3]).toHaveLength(1);
});

it("starts the advertised reading game and provides one new question per round without generation", async () => {
  const { topics } = await (await request(topicQuestion("Find a new reading topic"), true)).json();
  const { slug, game } = topics.choices[0];
  expect(slug).toBe("reading-theme");
  const response = await request({ ...topicQuestion("Play"), topic_request: { kind: "game", slug } }, true);
  expect(response.headers.get("cache-control")).toContain("no-store");
  const { activity, retryRounds } = await response.json();
  expect(activity).toMatchObject({ kind: "game", title: game.title });
  expect(activity.rounds).toHaveLength(game.rounds);
  expect(retryRounds).toHaveLength(game.rounds);
  expect(new Set([...activity.rounds, ...retryRounds].map(r => r.prompt)).size).toBe(6);
  expect(m.provider).not.toHaveBeenCalled();
});

it("constrains generated games to the selected skill and retries a text-only response explicitly", async () => {
  const start = { ...topicQuestion("A private draft"), topic_request: { kind: "game", slug: "reading-perspective" } };
  expect((await request(start, true)).status).toBe(503);
  expect(m.provider.mock.calls[0][1]).toBe("topic_game");
  expect(m.provider.mock.calls[0][2]).toMatchObject({ topic: "Compare narrators", subject: "reading" });
  expect(JSON.stringify(m.provider.mock.calls[0][2])).not.toMatch(/A private draft|80518a44|reading-perspective/);
  const question = { prompt: "Who narrates?", options: ["A spectator", "The runner"], correctIndex: 1, explanation: "The runner recalls the race." };
  const game = { kind: "game", title: "Read me", rounds: [question, { ...question, prompt: "Which idea?" }] };
  m.provider.mockResolvedValueOnce(JSON.stringify(game));
  const reply = await (await request(start, true)).json();
  expect(reply).toMatchObject({ activity: game });
  expect(reply).not.toHaveProperty("retryRounds");
});

it("still enforces quotas and the guardian policy for topic cards", async () => {
  m.rpc.mockResolvedValueOnce({ data: false });
  expect((await request(topicQuestion(), true)).status).toBe(429);
  vi.stubEnv("OUTCLASS_COMPANION_CHILD_CHAT_ENABLED", "false");
  profile.parent_email = "guardian@example.com";
  expect((await request(topicQuestion(), true)).status).toBe(403);
});

it("serves a personalized lab menu and starts the chosen model with no provider call or private evidence", async () => {
  const response = await request(topicQuestion("Explore math labs"), true);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  const menu = await response.json();
  expect(menu.labChoices.map((item: { slug: string }) => item.slug)).toEqual(["math-fractions", "math-linear-graphs"]);
  const choice = menu.labChoices[1];
  const play = await request({ ...topicQuestion("Open a lab"), topic_request: { kind: "lab", slug: choice.slug } }, true);
  expect(play.status).toBe(200);
  expect(play.headers.get("cache-control")).toContain("no-store");
  const data = await play.json();
  expect(data).toEqual({ reply: choice.reason, lab: { key: "slope", topic: choice } });
  expect(JSON.stringify([menu, data])).not.toMatch(/mastery|80518a44|learner|missedPrompts|answer|"prediction":|solution|chart|gap/);
  const direct = await request(topicQuestion("Open a fraction lab"), true);
  expect((await direct.json()).lab.key).toBe("fractions");
  expect(m.provider).not.toHaveBeenCalled();
});

it("rejects invented labs, graded launches, mixed requests and attempts to bypass access checks", async () => {
  const topic_request = { kind: "lab", slug: "math-fractions" };
  const labs = { kind: "labs" };
  for (const selected of [topic_request, labs]) {
    expect((await request({ topic_request: selected }, false)).status).toBe(400);
    expect((await request({ topic_request: selected, context: { stage: "practice" } }, true)).status).toBe(400);
    expect((await request({ topic_request: selected, make_plan: true }, true)).status).toBe(400);
    expect((await request({ topic_request: selected, photos: { images: [await photo()], consent: true } }, true)).status).toBe(400);
  }
  expect((await request({ topic_request: { ...topic_request, key: "area" } }, true)).status).toBe(400);
  expect((await request({ topic_request: { ...topic_request, slug: "math-quadratics" } }, true)).status).toBe(400);
  expect((await request({ topic_request: { ...topic_request, slug: "reading-theme" } }, true)).status).toBe(400);
  expect((await request({ topic_request: { ...topic_request, slug: "math-missing" } }, true)).status).toBe(404);
  m.rpc.mockResolvedValueOnce({ data: false });
  expect((await request({ topic_request }, true)).status).toBe(429);
  vi.stubEnv("OUTCLASS_COMPANION_CHILD_CHAT_ENABLED", "false");
  profile.parent_email = "guardian@example.test";
  expect((await request({ topic_request }, true)).status).toBe(403);
  expect((await request({ topic_request: labs }, true)).status).toBe(403);
  expect(m.provider).not.toHaveBeenCalled();
});
