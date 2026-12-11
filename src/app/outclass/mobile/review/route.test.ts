import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({ session: vi.fn(), due: vi.fn(), question: vi.fn(), seal: vi.fn() }));
vi.mock("@/lib/outclass/auth", () => ({ getOutclassHost: async () => false, getOutclassSession: mocks.session }));
vi.mock("@/lib/outclass/reviews", () => ({ dueReview: mocks.due, reviewQuestion: mocks.question, reviewReceipt: () => "review-key" }));
vi.mock("@/lib/outclass/item-selection", () => ({ sealOutclassSelection: mocks.seal }));

const id = "8fff6133-fc23-4103-8c60-311628dbb7ff";
const request = () => new Request("https://example.test/outclass/mobile/review?id=" + id);

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue({ status: "verified", accountId: "guardian", learnerId: "child", database: {} });
  mocks.due.mockResolvedValue({ next_review_at: "2026-12-01T00:00:00Z" });
  mocks.question.mockResolvedValue({ id: "item", prompt: "Which value?", options: ["3", "4"], correctIndex: 1, explanation: "Four." });
  mocks.seal.mockReturnValue("signed");
});

describe("native retention review", () => {
  it("assigns the due item to the active learner and withholds the answer", async () => {
    const response = await GET(request());
    expect(await response.json()).toEqual({ item: "item", prompt: "Which value?", options: ["3", "4"], selection: "signed", scheduled: "2026-12-01T00:00:00Z" });
    expect(mocks.due).toHaveBeenCalledWith({}, "child", id);
    expect(mocks.question).toHaveBeenCalledWith(id, { learner: "child", receipt: "review-key" });
    expect(mocks.seal).toHaveBeenCalledWith("child", "review-key", ["review-v2", "item"]);
  });
  it("handles a review completed on another device before the button was tapped", async () => {
    mocks.due.mockResolvedValue(null);
    expect((await GET(request())).status).toBe(410);
    expect(mocks.question).not.toHaveBeenCalled();
  });
  it("does not read the item bank in guardian mode", async () => {
    mocks.session.mockResolvedValue({ status: "verified", learnerId: null });
    expect((await GET(request())).status).toBe(403);
    expect(mocks.due).not.toHaveBeenCalled();
  });
});
