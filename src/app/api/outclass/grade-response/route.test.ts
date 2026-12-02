import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { studioCriteria, studioFeedbackSchema } from "@/lib/outclass/studio/contracts";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getOrigin: vi.fn(),
  takeRateLimit: vi.fn(),
  getProfile: vi.fn(),
  loadContext: vi.fn(),
  insertReceipt: vi.fn(),
  createProvider: vi.fn(),
}));

vi.mock("@/lib/outclass/auth", () => ({
  getOutclassHost: vi.fn().mockResolvedValue(false),
  getOutclassAuthOrigin: mocks.getOrigin,
  getOutclassSession: mocks.getSession,
}));

vi.mock("@/lib/outclass/admin", () => ({
  createOutclassAdminClient: () => ({
    rpc: () => ({ abortSignal: mocks.takeRateLimit }),
    from: () => ({
      select: () => ({ eq: () => ({ abortSignal: () => ({ maybeSingle: mocks.getProfile }) }) }),
    }),
  }),
}));

vi.mock("@/lib/outclass/studio/provider", () => ({ createStudioProvider: mocks.createProvider }));
vi.mock("@/lib/outclass/studio/service", () => ({
  loadStudioContext: mocks.loadContext,
  recordStudioPass: mocks.insertReceipt,
  StudioRequestError: class StudioRequestError extends Error { readonly status = 409; },
}));

const lessonId = "67180d28-5658-4b2f-88b6-1065e0e65f89";
const receiptId = "98615815-2906-44b4-a2f0-2108d14ac774";
const response = "I would move the main claim ahead of the background information because the reader needs to see the decision before the supporting details. The new budget should come first, then the project date.";

function request(payload: unknown, headers: Record<string, string> = {}) {
  return new NextRequest("https://outclass.example.test/api/outclass/grade-response", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getOrigin.mockResolvedValue("https://outclass.example.test");
  mocks.getSession.mockResolvedValue({ status: "verified", learnerId: "learner", isChild: false });
  mocks.takeRateLimit.mockResolvedValue({ data: true });
  mocks.getProfile.mockResolvedValue({ data: {
    school_status: "middle_school", parent_email: "guardian@example.test", guardian_verified_at: "2026-12-01T12:00:00Z",
  } });
  mocks.createProvider.mockReturnValue(null);
  mocks.insertReceipt.mockResolvedValue(receiptId);
  mocks.loadContext.mockResolvedValue({
    prompt: "Rewrite the paragraph so the main claim comes before the background information.",
    sample: "The project took place last year. The plan needs a new budget.",
    expectedResponse: "Place the claim before the background so the reader can follow the argument.",
    connection: "Arrange parts of an argument in order of importance.",
    strength: { title: "Order the steps in a process", subject: "engineering" },
    target: { title: "Organize the claim and background", subject: "writing" },
    rubric: studioCriteria(),
  });
});

describe("Studio grading endpoint", () => {
  it("blocks a pending learner before loading or sending their writing", async () => {
    mocks.getSession.mockResolvedValue({ status: "verified", learnerId: null, isChild: false });
    const result = await POST(request({ lesson_id: lessonId, stage: 2, response }));
    expect(result.status).toBe(403);
    expect(mocks.loadContext).not.toHaveBeenCalled();
    expect(mocks.createProvider).not.toHaveBeenCalled();
    expect(mocks.insertReceipt).not.toHaveBeenCalled();
  });

  it("grades the active stage for the verified learner and issues a server receipt", async () => {
    const result = await POST(request({ lesson_id: lessonId, stage: 2, response }));
    expect(result.status).toBe(200);
    expect(studioFeedbackSchema.parse(await result.json())).toMatchObject({ passed: true, receiptId, grader: "local" });
    expect(mocks.loadContext).toHaveBeenCalledWith(expect.anything(), "learner", lessonId, 2, expect.any(AbortSignal));
    expect(mocks.insertReceipt).toHaveBeenCalledWith(expect.anything(), "learner", lessonId, 2, expect.any(AbortSignal));
    expect(mocks.createProvider).not.toHaveBeenCalled();
  });

  it("records a managed learner's receipt under the child without loading the parent's profile", async () => {
    mocks.getSession.mockResolvedValue({ status: "verified", accountId: "guardian", learnerId: "child", isChild: true });
    const result = await POST(request({ lesson_id: lessonId, stage: 2, response }));
    expect(result.status).toBe(200);
    expect(mocks.loadContext).toHaveBeenCalledWith(expect.anything(), "child", lessonId, 2, expect.any(AbortSignal));
    expect(mocks.insertReceipt.mock.calls[0]).toContain("child");
    expect(mocks.getProfile).not.toHaveBeenCalled();
    expect(mocks.createProvider).not.toHaveBeenCalled();
  });

  it("keeps a failed attempt eligible for immediate revision without issuing a receipt", async () => {
    const result = await POST(request({ lesson_id: lessonId, stage: 2, response: "It looks fine to me." }));
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({ passed: false, receiptId: null });
    expect(mocks.insertReceipt).not.toHaveBeenCalled();

    const revised = await POST(request({ lesson_id: lessonId, stage: 2, response }));
    expect(await revised.json()).toMatchObject({ passed: true, receiptId });
  });

  it("applies the learner rate limit before loading the prompt or calling the model", async () => {
    mocks.takeRateLimit.mockResolvedValue({ data: false });
    const result = await POST(request({ lesson_id: lessonId, stage: 2, response }));
    expect(result.status).toBe(429);
    expect(result.headers.get("Retry-After")).toBe("60");
    expect(mocks.loadContext).not.toHaveBeenCalled();
    expect(mocks.createProvider).not.toHaveBeenCalled();
  });

  it("requires same-origin cookie auth or a verified bearer token", async () => {
    mocks.getOrigin.mockResolvedValue(null);
    const untrusted = await POST(request({ lesson_id: lessonId, stage: 2, response }));
    expect(untrusted.status).toBe(403);
    expect(mocks.getSession).not.toHaveBeenCalled();

    mocks.getSession.mockResolvedValue({ status: "signed-out" });
    const unverified = await POST(request({ lesson_id: lessonId, stage: 2, response }, { authorization: "Bearer rejected" }));
    expect(unverified.status).toBe(401);
    expect(mocks.getSession).toHaveBeenCalledWith(false, "rejected");
    expect(mocks.insertReceipt).not.toHaveBeenCalled();
  });
});
