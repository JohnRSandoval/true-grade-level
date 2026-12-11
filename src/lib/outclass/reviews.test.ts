import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/outclass/review/[nodeId]/complete/route";
import { recordOutclassProgress } from "./achievements";
import { createOutclassAdminClient } from "./admin";
import { sealOutclassSelection } from "./item-selection";
import { dueReview, reviewQuestion, reviewReceipt } from "./reviews";
import { skillCases } from "./skill-cases";
import type { Database } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("./admin", () => ({ createOutclassAdminClient: vi.fn(), getOutclassAdminCredentials: () => ({ key: "test-key" }) }));
vi.mock("./achievements", () => ({ recordOutclassProgress: vi.fn() }));
vi.mock("./auth", () => ({
  getOutclassAuthOrigin: () => "https://outclass.test",
  requireOutclassAccount: () => ({ database: db, learnerId: learner, brandedHost: false }),
  outclassAuthRedirect: (path: string) => new Response(path),
}));

const learner = "test-learner";
const nodeId = "f01a91cb-aa2f-48f1-ae87-49931659a195";
const itemId = "e3287be7-1d8f-414b-a7f5-d84393f889af";
const scheduled = "2026-01-01T00:00:00.000Z";
const receipt = reviewReceipt(nodeId, scheduled);
const assignment = { learner, receipt };
const slug = "math-linear-graphs";
const visual = skillCases[slug]![0];
const payload = { prompt: "What is the slope of y = 3x + 1?", options: ["3", "1", "4", "2"],
  correctIndex: 0, explanation: "The coefficient of x is 3.", transferHook: "Try a different line.", estimatedSeconds: 30 };
let retired = false;

const db = createClient<Database>("https://outclass.test", "test-key", {
  auth: { autoRefreshToken: false, persistSession: false },
  global: { fetch: async input => {
    const url = new URL(String(input));
    const id = url.searchParams.get("skill_node_id");
    switch (url.pathname.split("/").at(-1)) {
      case "outclass_skill_nodes":
        return Response.json([{ id: nodeId, slug, subject_id: "math", prerequisite_ids: [], grade_equivalent: 8, tier: "middle_school" }]);
      case "outclass_user_skill_states":
        return Response.json(["reopened", nodeId].filter(skill => !id || id.includes(skill)).map(skill_node_id => ({
          skill_node_id, status: "mastered", mastery_prob: 0.9, updated_at: scheduled, next_review_at: scheduled,
        })));
      case "outclass_progress_events":
        return Response.json(url.searchParams.has("event_key") ? [] : [{
          occurred_at: scheduled, kind: "quick_verify", context: { nodeId: "reopened", misses: [{ prompt: "Recheck" }] },
        }]);
      case "outclass_item_bank": {
        const common = { skill_node_id: nodeId, difficulty: -1, is_selectable: true };
        const rows = [
          { ...common, id: "figure", generation_key: "case-v1:" + slug + ":0",
            payload_json: { ...payload, prompt: visual[0], options: visual.slice(1) } },
          { ...common, id: "disabled", generation_key: "case-v1:" + slug + ":-1", payload_json: {}, is_selectable: false },
          { ...common, id: "obvious", generation_key: null,
            payload_json: { ...payload, prompt: "Choose a rule.", options: ["The only plausible rule because it explains all the data.", "A", "B", "C"] } },
          { ...common, id: itemId, generation_key: "starter:" + slug, payload_json: payload, is_selectable: !retired },
        ];
        return Response.json(rows.filter(row => !url.searchParams.has("id") || url.searchParams.get("id") === "eq." + row.id));
      }
      default:
        throw new Error("Unexpected table " + url.pathname);
    }
  } },
});

beforeEach(() => {
  vi.clearAllMocks();
  retired = false;
  vi.mocked(createOutclassAdminClient).mockReturnValue(db);
});

describe("retention review", () => {
  it("moves past reopened lifetime mastery on the schedule and blocks its direct review", async () => {
    expect((await dueReview(db, learner))?.skill_node_id).toBe(nodeId);
    expect(await dueReview(db, learner, "reopened")).toBeNull();
  });

  it("selects a balanced text-only item and replays its order, even after retirement", async () => {
    const positions = new Set<number>();
    for (let i = 0; i < 12; i++) {
      const context = { learner: learner + i, receipt };
      const item = (await reviewQuestion(nodeId, context))!;
      expect(item.id).toBe(itemId);
      expect(item.options[item.correctIndex]).toBe("3");
      positions.add(item.correctIndex);
      expect(await reviewQuestion(nodeId, context, itemId)).toEqual(item);
    }
    expect(positions.size).toBeGreaterThan(1);
    const item = await reviewQuestion(nodeId, assignment);
    retired = true;
    expect(await reviewQuestion(nodeId, assignment)).toBeNull();
    expect(await reviewQuestion(nodeId, assignment, itemId)).toEqual(item);
    expect(await reviewQuestion(nodeId, null, itemId)).toMatchObject(payload);
  });

  it("grades signed original and shuffled receipts but refuses missing or mismatched tokens", async () => {
    const submit = (selection: string, answer: number) => POST(new NextRequest("https://outclass.test/review", {
      method: "POST", body: new URLSearchParams({ scheduled, selection, item: itemId, answer: String(answer) }),
    }), { params: Promise.resolve({ nodeId }) });
    const item = (await reviewQuestion(nodeId, assignment))!;
    const token = sealOutclassSelection(learner, receipt, ["review-v2", itemId])!;
    await submit("", 0);
    await submit(sealOutclassSelection("other", receipt, ["review-v2", itemId])!, 0);
    expect(recordOutclassProgress).not.toHaveBeenCalled();
    await submit(token, item.correctIndex);
    await submit(token, (item.correctIndex + 1) % 4);
    await submit(sealOutclassSelection(learner, receipt, [itemId])!, 0);
    expect(vi.mocked(recordOutclassProgress).mock.calls.map(([, activity]) =>
      (activity.context as { passed: boolean }).passed)).toEqual([true, false, true]);
  });
});
