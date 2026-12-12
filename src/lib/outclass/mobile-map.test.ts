import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { mobileLearnHome } from "./mobile-map";
import { starterSubjects } from "./subjects";
import type { Database } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("./reviews", () => ({ dueReview: async () => null }));

function database(completed: boolean, missingEdges = false) {
  const results = {
    outclass_skill_nodes: ["engineering", "math", "science", "arts"].map((subject_id, i) => ({
      id: subject_id, title: subject_id, slug: subject_id, subject_id, grade_equivalent: 8,
      prerequisite_ids: i > 0 ? ["engineering"] : [],
    })),
    outclass_user_skill_states: [{ skill_node_id: "engineering", status: "mastered", mastery_prob: 0.95 }],
    outclass_transfer_edges: [],
  };
  const from = vi.fn((table: keyof typeof results | "outclass_diagnostic_sessions") => ({
    select(columns: string) {
      const data = table === "outclass_diagnostic_sessions"
        ? columns.includes("runner_revision") ? { id: "paused", runner_revision: 4, duration_minutes: 60 }
          : completed ? { completed_at: "2026-12-01", subject_scores_json: { math: { grade_equivalent: 8 } } } : null
        : results[table];
      const result = Promise.resolve({ data, error: missingEdges && table === "outclass_transfer_edges" ? { message: "unavailable" } : null });
      const query = Object.assign(result, {
        order: () => query, limit: () => query, contains: () => query, neq: () => query, in: () => query,
        eq: (column: string, value: string) => {
          if (column === "user_id") expect(value).toBe("active-child");
          return query;
        },
        range: async () => ({ data: [
          { completed_at: "2026-11-24", subject_scores_json: { math: { grade_equivalent: 6 }, science: { grade_equivalent: 7 } } },
        ], error: null }),
        maybeSingle: () => result,
      });
      return query;
    },
  }));
  const rpc = vi.fn(() => ({ single: async () => ({ data: { completed: 1 }, error: null }) }));
  return { client: { from, rpc } as unknown as SupabaseClient<Database>, rpc };
}

describe("mobile Learn home", () => {
  it("offers resume without generating daily bridges before the first completed assessment", async () => {
    const db = database(false);
    const home = await mobileLearnHome(db.client, "active-child", starterSubjects, true, []);
    expect(home.ongoingAssessment).toEqual({ id: "paused", revision: 4, minutes: 60 });
    expect(home).not.toHaveProperty("dailyPlan");
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("returns a mixed path AND the saved assessment for a mapped child", async () => {
    const db = database(true);
    const home = await mobileLearnHome(db.client, "active-child", starterSubjects, true, ["math"]);
    expect(db.rpc).toHaveBeenCalledWith("outclass_daily_bridge_progress_for", { learner_id: "active-child" });
    expect(home).toHaveProperty("ongoingAssessment.id", "paused");
    expect(home.grades).toMatchObject({ math: 8, science: 7 });
    expect(home).toMatchObject({ dailyPlan: { completed: 1, review: null } });
    if (!("dailyPlan" in home) || !home.dailyPlan.bridges) throw Error("Expected bridges");
    const bridges = home.dailyPlan.bridges;
    expect(new Set(bridges.map(bridge => bridge.subject)).size).toBe(3);
    expect(bridges.at(-1)?.subject).toBe("math"); // One completed bridge rotates the focus subject to the end.
    for (const bridge of bridges) {
      expect(bridge.id).toBe("engineering~" + bridge.targetId + "~visual_bridge");
      expect(bridge.strength).toBe("engineering");
    }
  });

  it("still offers genuine prerequisite bridges when transfer edges are unavailable", async () => {
    const db = database(true, true);
    const home = await mobileLearnHome(db.client, "active-child", starterSubjects, false, []);
    expect(home).toMatchObject({ dailyPlan: { bridges: expect.arrayContaining([
      expect.objectContaining({ strength: "engineering", subject: "math" }),
    ]) } });
  });
});
