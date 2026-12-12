import { EventEmitter } from "node:events";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const mock = vi.hoisted(() => ({
  origin: vi.fn(), session: vi.fn(), profile: vi.fn(), filter: vi.fn(), quota: vi.fn(),
  transcribe: vi.fn(), connect: vi.fn(), send: vi.fn(), close: vi.fn(), play: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassAuthOrigin: mock.origin, getOutclassHost: () => false, getOutclassSession: mock.session,
}));
vi.mock("@/lib/outclass/admin", () => ({ createOutclassAdminClient: () => ({
  rpc: mock.quota,
  from: (table: string) => ({ select: () => ({
    eq: (field: string, value: string) => {
      mock.filter(table, field, value);
      return { maybeSingle: mock.profile };
    },
  }) }),
}) }));
vi.mock("openai", () => ({
  default: class { audio = { transcriptions: { create: mock.transcribe } }; },
  toFile: (bytes: Buffer, name: string, options: object) => ({ bytes, name, ...options }),
}));
vi.mock("openai/realtime/ws", () => ({
  OpenAIRealtimeWS: class extends EventEmitter {
    socket = new EventEmitter();
    constructor(options: unknown) {
      super();
      mock.connect(options);
      queueMicrotask(() => this.socket.emit("open"));
    }
    send(event: unknown) { mock.send(event); mock.play(this); }
    close() { mock.close(); this.socket.emit("close"); }
  },
}));

const origin = "https://outclass.test";
const url = origin + "/api/outclass/companion/voice";
const profile = { school_status: "college", parent_email: null, guardian_verified_at: null, account_role: "learner" };
const verified = { status: "verified", learnerId: "active", isChild: false, mode: "learner" };
const speak = { "x-outclass-voice": "speak", "content-type": "application/json" };
const record = { "x-outclass-voice": "transcribe", "content-type": "audio/webm;codecs=opus", "x-outclass-consent": "yes" };
const webm = Buffer.concat([Buffer.from("1a45dfa3", "hex"), Buffer.from("webm"), Buffer.alloc(32)]);
const passage = JSON.stringify({ text: "How many \n dots?" });
const delta = (ws: EventEmitter, data: Buffer) => ws.emit("response.output_audio.delta", { delta: data.toString("base64") });
const done = (ws: EventEmitter, status = "completed") => ws.emit("response.done", { response: { status } });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("OPENAI_API_KEY", "mock");
  mock.origin.mockResolvedValue(origin);
  mock.session.mockResolvedValue(verified);
  mock.profile.mockResolvedValue({ data: profile });
  mock.quota.mockResolvedValue({ data: true });
  mock.transcribe.mockResolvedValue({ text: "  How\u0000 many \n dots?  " });
  mock.play.mockImplementation((ws: EventEmitter) => {
    delta(ws, Buffer.from([1, 2]));
    delta(ws, Buffer.from([3, 4]));
    done(ws);
  });
});
afterEach(() => { vi.unstubAllEnvs(); });

function post(body: BodyInit = passage, headers: Record<string, string> = speak, signal?: AbortSignal) {
  return POST(new NextRequest(url, { method: "POST", body, headers: { origin, ...headers }, signal }));
}

async function access(site = "same-origin") {
  const response = await GET(new NextRequest(url, { headers: { "sec-fetch-site": site } }));
  expect(response.headers.get("cache-control")).toContain("no-store");
  return response.json();
}

describe("voice access", () => {
  it("returns only an eligibility flag on same-origin GET, without using quota", async () => {
    mock.origin.mockResolvedValue(null);
    expect(await access()).toEqual({ allowed: true });
    expect(mock.filter).toHaveBeenCalledWith("outclass_profiles", "user_id", "active");
    expect(await access("cross-site")).toEqual({ allowed: false });
    mock.session.mockResolvedValueOnce({ status: "signed-out" });
    expect(await access()).toEqual({ allowed: false });
    mock.profile.mockRejectedValueOnce(new Error("sensitive details"));
    expect(await access()).toEqual({ allowed: false });
    expect(mock.quota).not.toHaveBeenCalled();
  });

  it("requires a trusted origin, an active verified learner and an available provider", async () => {
    mock.origin.mockResolvedValueOnce(null).mockResolvedValueOnce("http://outclass.test");
    expect((await post()).status).toBe(403);
    expect((await post()).status).toBe(403);
    mock.session.mockResolvedValueOnce({ status: "signed-out" }).mockResolvedValueOnce({ status: "unavailable" })
      .mockResolvedValueOnce({ ...verified, learnerId: null }).mockResolvedValueOnce({ ...verified, isChild: true })
      .mockResolvedValueOnce({ ...verified, mode: "guardian" });
    for (const status of [401, 503, 403, 403, 403]) expect((await post()).status).toBe(status);
    expect(mock.profile).not.toHaveBeenCalled();
    vi.stubEnv("OPENAI_API_KEY", "");
    expect((await post()).status).toBe(503);
    expect(mock.quota).not.toHaveBeenCalled();
  });

  it.each([{ parent_email: "private@example.test" }, { school_status: "middle_school" },
    { guardian_verified_at: "2026-01-01" }, { account_role: "guardian" }])("honors photo restrictions for %o", async fields => {
    mock.profile.mockResolvedValue({ data: { ...profile, ...fields } });
    expect(await access()).toEqual({ allowed: false });
    expect((await post()).status).toBe(403);
    expect((await post(webm, record)).status).toBe(403);
    expect(mock.quota).not.toHaveBeenCalled();
  });

  it("enforces the existing generation quota before either operation", async () => {
    mock.quota.mockResolvedValueOnce({ data: false }).mockResolvedValueOnce({ error: "details" });
    const limited = await post();
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("60");
    expect((await post(webm, record)).status).toBe(503);
    expect(mock.quota).toHaveBeenCalledWith("outclass_take_generation_request", { learner_id: "active" });
    expect(mock.connect).not.toHaveBeenCalled();
    expect(mock.transcribe).not.toHaveBeenCalled();
  });
});

describe("dictation", () => {
  it("requires consent and a supported container, bounding uploads even without a content length", async () => {
    expect((await post(webm, { ...record, "x-outclass-consent": "no" })).status).toBe(400);
    expect((await post(webm, { ...record, "content-type": "video/webm" })).status).toBe(415);
    expect((await post(webm, { ...record, "content-type": "audio/ogg" })).status).toBe(400);
    expect((await post(webm, { ...record, "content-length": "4000001" })).status).toBe(413);
    const cancel = vi.fn();
    const stream = new ReadableStream({ start(c) { c.enqueue(webm); c.enqueue(new Uint8Array(4_000_000)); }, cancel });
    expect((await post(stream, record)).status).toBe(413);
    expect(cancel).toHaveBeenCalledOnce();
    expect(mock.quota).not.toHaveBeenCalled();
  });

  it.each([
    ["webm;codecs=opus", webm],
    ["mp4", Buffer.concat([Buffer.alloc(4), Buffer.from("ftyp"), Buffer.alloc(32)])],
    ["ogg", Buffer.concat([Buffer.from("OggS"), Buffer.alloc(32)])],
  ] as const)("accepts a %s recording, with no caller-provided filename", async (format, bytes) => {
    const response = await post(bytes, { ...record, "content-type": "audio/" + format });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({ text: "How many dots?" });
    const ext = format.split(";")[0];
    expect(mock.transcribe).toHaveBeenCalledWith({ model: "gpt-transcribe",
      file: { bytes, name: "question." + ext, type: "audio/" + ext } }, { signal: expect.any(AbortSignal) });
  });

  it("withholds empty, excessive and private transcripts and provider errors", async () => {
    for (const text of ["   ", "x".repeat(2001), "phone me at 555-123-4567"]) {
      mock.transcribe.mockResolvedValueOnce({ text });
      const response = await post(webm, record);
      expect(response.status).toBe(422);
      expect(await response.json()).toEqual({ error: expect.any(String) });
    }
    mock.transcribe.mockRejectedValueOnce(new Error("private transcript"));
    expect(await (await post(webm, record)).text()).not.toContain("private transcript");
  });
});

describe("spoken replies", () => {
  it("accepts bounded plain text, rejects custom voices and filters private details", async () => {
    expect((await post(passage, { ...speak, "x-outclass-voice": "" })).status).toBe(400);
    expect((await post(passage, { ...speak, "content-type": "text/plain" })).status).toBe(415);
    expect((await post(".".repeat(12_001))).status).toBe(413);
    for (const value of [null, { text: "   " }, { text: "x".repeat(1601) }, { text: "me@example.test" },
      { text: "read this", voice: "clone" }]) expect((await post(JSON.stringify(value))).status).toBe(400);
    expect(mock.quota).not.toHaveBeenCalled();
  });

  it("requests a built-in voice with no conversation history and packs ordered PCM chunks into a WAV", async () => {
    const response = await post();
    expect(mock.connect).toHaveBeenCalledWith(expect.objectContaining({ model: "gpt-realtime-2.1-mini" }));
    const event = mock.send.mock.calls[0][0];
    expect(event).toMatchObject({ type: "response.create", response: { tools: [], conversation: "none",
      audio: { output: { voice: "marin", format: { type: "audio/pcm", rate: 24000 } } } } });
    expect(event.response.input[0].content[0].text).toBe(JSON.stringify({ passage: "How many dots?" }));
    expect(response.headers.get("content-type")).toBe("audio/wav");
    expect(response.headers.get("cache-control")).toContain("no-store");
    const wav = Buffer.from(await response.arrayBuffer());
    expect(wav.toString("ascii", 0, 4)).toBe("RIFF");
    expect(wav.toString("ascii", 8, 16)).toBe("WAVEfmt ");
    expect(wav.readUInt32LE(24)).toBe(24_000);
    expect(wav.readUInt32LE(40)).toBe(4);
    expect([...wav.subarray(44)]).toEqual([1, 2, 3, 4]);
    expect(mock.close).toHaveBeenCalledOnce();
  });

  it("keeps a long voice reply below the response body limit", async () => {
    mock.play.mockImplementation((ws: EventEmitter) => {
      const block = Buffer.alloc(1_000_000);
      for (let i = 0; i < 5; i++) delta(ws, block);
      done(ws);
    });
    const wav = Buffer.from(await (await post()).arrayBuffer());
    expect(wav.readUInt32LE(24)).toBe(12_000);
    expect(wav.readUInt32LE(40)).toBe(2_500_000);
    expect(wav.byteLength).toBe(2_500_044);
  });

  it("closes aborted, failed and incomplete streams without exposing audio or diagnostics", async () => {
    const controller = new AbortController();
    mock.play.mockImplementationOnce((ws: EventEmitter) => {
      delta(ws, Buffer.from([0, 1]));
      done(ws, "incomplete");
    }).mockImplementationOnce((ws: EventEmitter) => ws.emit("error", new Error("private details")))
      .mockImplementationOnce(() => controller.abort());
    expect((await post()).status).toBe(503);
    expect(await (await post()).text()).not.toContain("private details");
    expect((await post(passage, speak, controller.signal)).status).toBe(504);
    expect(mock.close).toHaveBeenCalledTimes(3);
  });
});
