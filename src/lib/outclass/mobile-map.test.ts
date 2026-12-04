import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { mobileLearnHome } from "./mobile-map";
import { dashboardLessonPath, graphForLearner } from "./dashboard";
import { savedSprintBridge } from "./sprint-import-preview";
import { starterSubjects } from "./subjects";
import type { Database, OutclassSkillNode, OutclassTransferEdge } from "./types";

vi.mock("server-only", () => ({}));
vi.mock("./reviews", () => ({ dueReview: async () => null }));

const engineeringId = "10000000-0000-4000-8000-000000000001";
const mathId = "10000000-0000-4000-8000-000000000002";
const scienceId = "10000000-0000-4000-8000-000000000003";

function database(completed: boolean, missingEdges = false, sprint = false, targetMastered = false) {
  const ids = sprint ? [engineeringId, mathId, scienceId, "arts"] : ["engineering", "math", "science", "arts"];
  const responses = [
    { item_id: engineeringId, skill_node_id: engineeringId, subject: "engineering" as const, correct: true, choice: 0,
      prompt: "Engineering question", options: ["A", "B", "C", "D"], correctIndex: 0, explanation: "A is right", skillTitle: "Engineering" },
    { item_id: mathId, skill_node_id: mathId, subject: "math" as const, correct: false, choice: 2,
      prompt: "Math question", options: ["A", "B", "C", "D"], correctIndex: 1, explanation: "B is right", skillTitle: "Math" },
  ];
  const results = {
    outclass_skill_nodes: ["engineering", "math", "science", "arts"].map((subject_id, i) => ({
      id: ids[i], title: subject_id, slug: subject_id, subject_id, grade_equivalent: 8,
      prerequisite_ids: i > 0 ? [ids[0]] : [],
    })) as OutclassSkillNode[],
    outclass_user_skill_states: [{ skill_node_id: ids[0], status: "mastered" as const, mastery_prob: 0.95 },
      ...(targetMastered ? [{ skill_node_id: mathId, status: "mastered" as const, mastery_prob: 0.99 }] : [])],
    outclass_transfer_edges: sprint ? [{ source_node_id: engineeringId, target_node_id: mathId,
      bridge_concept: "Use programs to reason about probability", recommended_widget: "code_sandbox" }] as OutclassTransferEdge[] : [],
  };
  const from = vi.fn((table: keyof typeof results | "outclass_diagnostic_sessions") => ({
    select(columns: string) {
      const data = table === "outclass_diagnostic_sessions"
        ? columns.includes("runner_revision") ? { id: "paused", runner_revision: 4, duration_minutes: 60 }
          : columns.includes("responses_json") ? sprint && { completed_at: "2026-12-01", subject_scores_json: {}, responses_json: responses }
            : completed ? { completed_at: "2026-12-01", subject_scores_json: {} } : null
        : results[table];
      const result = Promise.resolve({ data, error: missingEdges && table === "outclass_transfer_edges" ? { message: "unavailable" } : null });
      const query = Object.assign(result, {
        order: () => query, limit: () => query, contains: () => query, neq: () => query, in: () => query,
        eq: (column: string, value: string) => {
          if (column === "user_id") expect(value).toBe("active-child");
          return query;
        },
        maybeSingle: () => result,
      });
      return query;
    },
  }));
  const rpc = vi.fn(() => ({ single: async () => ({ data: { completed: 1 }, error: null }) }));
  return { client: { from, rpc } as unknown as SupabaseClient<Database>, rpc, results, responses };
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

  it("opens the same saved sprint bridge as Web and returns only missed answers for review", async () => {
    const db = database(false, false, true);
    const { outclass_skill_nodes: nodes, outclass_user_skill_states: states, outclass_transfer_edges: edges } = db.results;
    const web = savedSprintBridge(db.responses, graphForLearner(nodes, states), edges, []);
    expect(web && dashboardLessonPath(web, false)).toBe(`/outclass/learn/${engineeringId}~${mathId}~code_sandbox`);

    const home = await mobileLearnHome(db.client, "active-child", starterSubjects, false, ["science"]);
    expect(home).toMatchObject({ sprintBaseline: {
      bridge: { id: `${engineeringId}~${mathId}~code_sandbox` },
      missed: [{ id: mathId, chosenAnswer: "C", correctAnswer: "B", explanation: "B is right" }],
    } });
    const child = await mobileLearnHome(db.client, "active-child", starterSubjects, true, []);
    expect(child).not.toHaveProperty("sprintBaseline");
  });

  it("offers a current bridge when the original sprint target is already mastered", async () => {
    const db = database(false, false, true, true);
    const home = await mobileLearnHome(db.client, "active-child", starterSubjects, false, ["science"]);
    expect(home).toMatchObject({ sprintBaseline: { bridge: { targetId: scienceId } } });
  });
});
