import { NextRequest } from "next/server";
import sharp from "sharp";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { jpegPrefix, maxPhotoBytes } from "@/lib/outclass/work-review/contract";
import type { PhotoLesson, PhotoLessonSet } from "@/lib/outclass/work-review/lesson-contract";
import { POST } from "./route";

// Exercise the route through real decoding, provider request construction and
// response validation. No credentials, external requests or live learner data.
const m = vi.hoisted(() => ({
  origin: vi.fn(), session: vi.fn(), profile: vi.fn(), filter: vi.fn(), quota: vi.fn(), generate: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("openai", () => ({ default: class { responses = { create: m.generate }; } }));
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassAuthOrigin: m.origin, getOutclassHost: () => false, getOutclassSession: m.session,
}));
vi.mock("@/lib/outclass/admin", () => ({ createOutclassAdminClient: () => ({
  rpc: m.quota,
  from: (table: string) => ({
    select: () => ({
      data: [skill],
      eq: (field: string, value: string) => {
        m.filter(table, field, value);
        return { maybeSingle: () => table === "outclass_profiles" ? m.profile() : { data: value === skill.id ? skill : null } };
      },
    }),
  }),
}) }));

const origin = "https://outclass.test";
const skill = { id: "80518a44-bb4b-47e7-ae18-da42e120af37", title: "Solve equations", slug: "math-equations" };
const profile = { school_status: "college", parent_email: null, guardian_verified_at: null, account_role: "learner" };
const review = {
  status: "on_track", steps: [{ work: "2x = 10", verdict: "correct", feedback: "You isolated the term." }],
  strength: "You kept both sides balanced.", next_step: "Undo multiplication.", question: "How do you undo doubling?",
};
const part = {
  title: "Undo addition", explanation: "Subtract the same amount from both sides.", example: "x + 1 = 5 gives x = 4.",
  prompt: "Solve x + 3 = 9.", options: ["3", "6", "9", "12"], correctIndex: 1, feedback: "Subtract 3 from 9.",
};
const lesson = {
  title: "Balancing equations", reading: "The page includes one-step equations.", topics: ["Inverse operations"],
  skill_slug: skill.slug, parts: [part, { ...part, title: "Undo multiplication", explanation: "Divide both sides.",
    example: "3x = 3 gives x = 1.", prompt: "Solve 2x = 6.", feedback: "Divide both sides by 2.", correctIndex: 0 }],
};
const generated = (value: unknown) => ({ status: "completed", output_text: JSON.stringify(value) });

let image: string;
beforeAll(async () => {
  const jpeg = await sharp({ create: { width: 80, height: 80, channels: 3, background: "white" } })
    .withMetadata().jpeg().toBuffer();
  image = jpegPrefix + jpeg.toString("base64");
});
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("OPENAI_API_KEY", "mock-provider-only");
  vi.stubEnv("OUTCLASS_WORK_REVIEW_MODEL", "mock-model");
  m.origin.mockResolvedValue(origin);
  m.session.mockResolvedValue({ status: "verified", learnerId: "active" });
  m.profile.mockResolvedValue({ data: profile });
  m.quota.mockResolvedValue({ data: true });
  m.generate.mockResolvedValue(generated(review));
});
afterEach(() => vi.unstubAllEnvs());

function request(changes: object | string = {}, headers: Record<string, string> = {}) {
  return POST(new NextRequest(origin + "/api/outclass/work-review", {
    method: "POST", headers: { "content-type": "application/json", ...headers },
    body: typeof changes === "string" ? changes : JSON.stringify({ consent: true, image, ...changes }),
  }));
}

describe("work review access and limits", () => {
  it("requires a trusted origin and an active verified learner", async () => {
    m.origin.mockResolvedValueOnce(null).mockResolvedValueOnce("http://outclass.test");
    expect((await request()).status).toBe(403);
    expect((await request()).status).toBe(403);
    m.session.mockResolvedValueOnce({ status: "unavailable" }).mockResolvedValueOnce({ status: "anonymous" })
      .mockResolvedValueOnce({ status: "verified", learnerId: null })
      .mockResolvedValueOnce({ status: "verified", learnerId: "child", isChild: true });
    for (const status of [503, 401, 403, 403]) expect((await request()).status).toBe(status);
    expect(m.profile).not.toHaveBeenCalled();
    expect(m.generate).not.toHaveBeenCalled();
  });

  it.each(["review", "lesson"])("blocks protected profiles for %s before using quota", async mode => {
    m.profile.mockResolvedValueOnce({ data: { ...profile, parent_email: "guardian@example.test" } });
    expect((await request({ mode })).status).toBe(403);
    expect(m.quota).not.toHaveBeenCalled();
    expect(m.generate).not.toHaveBeenCalled();
  });

  it("fails closed without a provider or a working profile lookup", async () => {
    m.profile.mockResolvedValueOnce({ error: new Error("private profile details") });
    const response = await request();
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("private profile details");
    vi.stubEnv("OPENAI_API_KEY", "");
    expect((await request()).status).toBe(503);
    expect(m.generate).not.toHaveBeenCalled();
  });

  it("checks the request size even if no content length is supplied", async () => {
    expect((await request({}, { "content-type": "text/plain" })).status).toBe(415);
    expect((await request({}, { "content-length": "3000000" })).status).toBe(413);
    const padded = " ".repeat(2_830_000) + JSON.stringify({ image, consent: true });
    expect([400, 413]).toContain((await request(padded)).status);
    expect(m.quota).not.toHaveBeenCalled();
    expect(m.generate).not.toHaveBeenCalled();
  });

  it("requires explicit consent and rejects malformed input, impersonation and identifying notes", async () => {
    for (const invalid of ["{", { consent: false }, { consent: undefined }, { consent: "true" },
      { mode: "answers" }, { mode: "lesson", consent: false }, { learner_id: "another" },
      { skill_node_id: "no" }, { image: "https://example.test/photo" }, { question: "a".repeat(1201) },
      { question: "My name is Jane" }, { question: "a@example.test" }, { question: "https://example.test" }]) {
      expect((await request(invalid)).status).toBe(400);
    }
    expect(m.quota).not.toHaveBeenCalled();
    expect(m.generate).not.toHaveBeenCalled();
  });

  it("rejects invalid photos before contacting Otto", async () => {
    expect((await request({ image: jpegPrefix + "%%%%" })).status).toBe(400);
    expect(m.quota).not.toHaveBeenCalled();
    expect((await request({ image: jpegPrefix + "/9j/AA==" })).status).toBe(400);
    expect(m.generate).not.toHaveBeenCalled();
  });

  it("rejects an unknown skill before consuming a generation request", async () => {
    expect((await request({ skill_node_id: "80518a44-bb4b-47e7-ae18-da42e120af38" })).status).toBe(404);
    expect(m.quota).not.toHaveBeenCalled();
    expect(m.generate).not.toHaveBeenCalled();
  });

  it("limits generation per learner and returns retry metadata", async () => {
    m.quota.mockResolvedValueOnce({ data: false });
    const response = await request({ mode: "lesson" });
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("60");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(m.generate).not.toHaveBeenCalled();
  });
});

describe("work review responses", () => {
  it("defaults to review, strips metadata and sends only the selected topic, trimmed question and cleaned image", async () => {
    const response = await request({ skill_node_id: skill.id, question: "  What next? " });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(await response.json()).toEqual({ review });
    expect(m.filter).toHaveBeenCalledWith("outclass_profiles", "user_id", "active");
    expect(m.quota).toHaveBeenCalledWith("outclass_take_generation_request", { learner_id: "active" });
    expect(m.generate).toHaveBeenCalledOnce();
    const [payload, options] = m.generate.mock.calls[0];
    expect(payload.store).toBe(false);
    expect(options.signal).toBeInstanceOf(AbortSignal);
    const [text, photo] = payload.input[0].content;
    expect(JSON.parse(text.text)).toEqual({ topic: skill.title, question: "What next?" });
    expect(photo.type).toBe("input_image");
    expect(photo.image_url).toMatch(/^data:image\/jpeg;base64,/);
    expect(photo.image_url).not.toBe(image);
    expect(JSON.stringify(payload)).not.toContain(skill.id);
  });

  it("builds a lesson with a vetted skill link, preserving answer correctness after shuffling", async () => {
    m.generate.mockResolvedValueOnce(generated({ lesson }));
    const response = await request({ mode: "lesson", question: "The second line says 2x." });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    const result = await response.json() as { lesson: PhotoLesson; matchedSkill: typeof skill };
    expect(result.matchedSkill).toEqual(skill);
    expect(result.lesson.parts.map(p => p.options[p.correctIndex])).toEqual(["6", "3"]);
    const [payload] = m.generate.mock.calls[0];
    expect(payload.store).toBe(false);
    expect(JSON.parse(payload.input[0].content[0].text)).toEqual({
      topic: null, question: "The second line says 2x.", allowed_skill_slugs: [skill.slug],
    });
  });

  it("omits a recommended link when the generated topic is outside the catalog", async () => {
    m.generate.mockResolvedValueOnce(generated({ lesson: { ...lesson, skill_slug: "unlisted" } }));
    const response = await request({ mode: "lesson" });
    const result = await response.json();
    expect(result.lesson.skill_slug).toBeNull();
    expect(result.matchedSkill).toBeUndefined();
  });

  it("returns actionable errors instead of invalid, unreadable or incomplete results", async () => {
    m.generate.mockResolvedValueOnce(generated({ lesson: null })).mockResolvedValueOnce(generated({ ...review, steps: [] }))
      .mockResolvedValueOnce({ status: "incomplete" });
    for (const mode of ["lesson", "review", "review"]) {
      const response = await request({ mode });
      expect(response.status).toBe(422);
      expect(await response.json()).toEqual({ error: expect.any(String) });
    }
  });

  it("does not expose provider exceptions or photo data on failure", async () => {
    m.generate.mockRejectedValueOnce(new Error("internal error " + image));
    const response = await request();
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(await response.text()).not.toMatch(/internal error|base64/);
  });
});

function pageRequest(images: string[], extra: object = {}) {
  return request(JSON.stringify({ mode: "lesson", images, consent: true, ...extra }));
}

describe("photo lesson sets", () => {
  it("cleans all five pages before one non-stored request and returns ordered, vetted subject groups", async () => {
    const photos = await Promise.all([58, 68, 78, 88, 98].map(async width => {
      const jpeg = await sharp({ create: { width, height: 80, channels: 3, background: "white" } })
        .withMetadata().jpeg().toBuffer();
      return jpegPrefix + jpeg.toString("base64");
    }));
    vi.stubEnv("OUTCLASS_WORK_REVIEW_MODEL", "");
    vi.stubEnv("OUTCLASS_OTTO_MODEL", "");
    m.generate.mockResolvedValueOnce(generated({
      lessons: [
        { subject: "History", pages: [5, 2], lesson: { ...lesson, skill_slug: "unknown" } },
        { subject: "Mathematics", pages: [4, 1], lesson },
      ], unreadablePages: [3],
    }));
    const response = await pageRequest(photos, { skill_node_id: skill.id, question: "  Review my notes.  " });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    const set = await response.json() as PhotoLessonSet;
    expect(set.unreadablePages).toEqual([3]);
    expect(set.lessons).toHaveLength(2);
    expect(set.lessons[0]).toMatchObject({ pages: [1, 4], subject: "Math", matchedSkill: skill });
    expect(set.lessons[1]).toMatchObject({ pages: [2, 5], subject: "History", lesson: { skill_slug: null } });
    expect(set.lessons[1].matchedSkill).toBeUndefined();
    for (const group of set.lessons) {
      expect(group.lesson.parts.map(p => p.options[p.correctIndex])).toEqual(["6", "3"]);
    }
    expect(m.quota).toHaveBeenCalledOnce();
    expect(m.generate).toHaveBeenCalledOnce();
    const [payload, options] = m.generate.mock.calls[0];
    expect(payload).toMatchObject({
      model: "gpt-6.3-astra", reasoning: { effort: "low" }, store: false,
      text: { format: { name: "photo_lesson_set", type: "json_schema", strict: true } },
    });
    expect(options.signal).toBeInstanceOf(AbortSignal);
    const [note, ...cleaned] = payload.input[0].content;
    expect(JSON.parse(note.text)).toEqual({
      topic: skill.title, question: "Review my notes.", allowed_skill_slugs: [skill.slug], page_count: 5,
    });
    expect(cleaned).toHaveLength(5);
    for (const [index, photo] of cleaned.entries()) {
      expect(photo).toMatchObject({ type: "input_image", detail: "high" });
      expect(photo.image_url).not.toBe(photos[index]);
      const info = await sharp(Buffer.from(photo.image_url.slice(jpegPrefix.length), "base64")).metadata();
      expect(info.exif).toBeUndefined();
      expect(info.width).toBe(58 + 10 * index);
    }
    expect(JSON.stringify(payload)).not.toContain(skill.id);
  });

  it.each([1, 3])("delivers a single cohesive lesson for %i pages of the same subject", async count => {
    const pages = Array.from({ length: count }, (_, index) => index + 1);
    m.generate.mockResolvedValueOnce(generated({ lessons: [{ subject: "Math", pages, lesson }], unreadablePages: [] }));
    const response = await pageRequest(pages.map(() => image));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.lessons).toHaveLength(1);
    expect(result.lessons[0]).toMatchObject({ subject: "Math", pages, matchedSkill: skill });
  });

  it("requires one to five JPEGs with consent in lesson mode and applies the same privacy rules", async () => {
    for (const extra of [{ images: [] }, { images: Array(6).fill(image) }, { mode: "review" }, { mode: undefined },
      { image }, { consent: false }, { question: "pupil@example.test" }, { learner_id: "another" },
      { images: [image, "https://example.test/private"] }]) {
      expect((await pageRequest([image], extra)).status).toBe(400);
    }
    m.session.mockResolvedValueOnce({ status: "verified", learnerId: "managed", isChild: true });
    expect((await pageRequest([image])).status).toBe(403);
    m.profile.mockResolvedValueOnce({ data: { ...profile, school_status: "elementary" } });
    expect((await pageRequest([image])).status).toBe(403);
    expect(m.quota).not.toHaveBeenCalled();
    expect(m.generate).not.toHaveBeenCalled();
  });

  it("bounds both the encoded set and the complete streamed body, including unknown content lengths", async () => {
    const url = jpegPrefix + "/9j/" + "A".repeat(1_960_000);
    expect((await pageRequest([url, url])).status).toBe(413);
    const tooBig = jpegPrefix + "/9j/" + "A".repeat(Math.ceil(maxPhotoBytes / 3) * 4);
    expect((await pageRequest([tooBig])).status).toBe(400);
    expect((await request({}, { "content-length": "4000001" })).status).toBe(413);
    expect((await request(" ".repeat(4_000_001))).status).toBe(413);
    expect(m.quota).not.toHaveBeenCalled();
    expect(m.generate).not.toHaveBeenCalled();
  });

  it("identifies a corrupt later photo before sending any images and respects the generation quota", async () => {
    const bad = await pageRequest([image, jpegPrefix + "/9j/AA=="]);
    expect(bad.status).toBe(400);
    expect((await bad.json()).error).toContain("photo 2");
    m.quota.mockResolvedValueOnce({ data: false });
    expect((await pageRequest([image, image])).status).toBe(429);
    expect(m.generate).not.toHaveBeenCalled();
  });

  it("gives actionable responses for unreadable sets, incomplete grouping and provider timeouts", async () => {
    m.generate.mockResolvedValueOnce(generated({ lessons: [], unreadablePages: [1, 2] }))
      .mockResolvedValueOnce(generated({ lessons: [{ subject: "Math", pages: [1], lesson }], unreadablePages: [] }))
      .mockRejectedValueOnce(Object.assign(new Error("private details"), { name: "APIConnectionTimeoutError" }));
    const empty = await pageRequest([image, image]);
    expect(empty.status).toBe(422);
    expect(await empty.json()).toMatchObject({ unreadablePages: [1, 2], error: expect.any(String) });
    expect((await pageRequest([image, image])).status).toBe(422);
    const timeout = await pageRequest([image, image]);
    expect(timeout.status).toBe(504);
    expect(await timeout.text()).not.toMatch(/private details|base64/);
  });
});
