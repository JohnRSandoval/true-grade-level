import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({
  session: vi.fn(), node: vi.fn(), existing: vi.fn(), items: vi.fn(), seal: vi.fn(),
}));
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassHost: async () => false, getOutclassSession: mocks.session,
}));
vi.mock("@/lib/outclass/admin", () => ({ createOutclassAdminClient: () => ({}) }));
vi.mock("@/lib/outclass/item-selection", () => ({ sealOutclassSelection: mocks.seal }));
vi.mock("@/lib/outclass/skill-check", () => ({
  checkDay: () => "2026-12-02", checkReceiptKey: () => "receipt", readCheckResult: mocks.existing,
  getCheckItems: mocks.items, workedSkillExample: () => ({ skill: "Count and compare" }),
}));

const id = "8fff6133-fc23-4103-8c60-311628dbb7ff";
const request = () => new Request("https://example.test/outclass/mobile/skills?id=" + id);

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue({
    status: "verified", learnerId: "child", accountId: "parent",
    database: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.node }) }) }) },
  });
  mocks.node.mockResolvedValue({ data: { slug: "count", subject_id: "math", prerequisite_ids: [] } });
  mocks.items.mockResolvedValue({
    items: [{ question: { prompt: "Which is larger?", options: ["4", "5"] }, answer: 1 }], bankIds: [id],
  });
  mocks.seal.mockReturnValue("sealed-selection");
});

describe("native skill check contract", () => {
  it("requires an active learner before reading the bank", async () => {
    mocks.session.mockResolvedValue({ status: "verified", learnerId: null });
    expect((await GET(request())).status).toBe(403);
    expect(mocks.items).not.toHaveBeenCalled();
  });
  it("uses the active child and returns only learner-facing questions", async () => {
    const response = await GET(request());
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(await response.json()).toEqual({ day: "2026-12-02", selection: "sealed-selection",
      questions: [{ prompt: "Which is larger?", options: ["4", "5"] }], example: { skill: "Count and compare" } });
    expect(mocks.seal).toHaveBeenCalledWith("child", "receipt", [id]);
  });
  it("reopens the existing web receipt without assigning another check", async () => {
    mocks.existing.mockResolvedValue({ correctCount: 2, xpAwarded: 10 });
    expect(await (await GET(request())).json()).toMatchObject({ result: { correctCount: 2, xpAwarded: 10 }, questions: [] });
    expect(mocks.items).not.toHaveBeenCalled();
  });
});
