import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { DashboardNode } from "../dashboard";
import type { Database } from "../types";
import { chatPlan } from "./chat-plan";
import { weeklyPaces } from "./plan";

vi.mock("server-only", () => ({}));

function skill(slug: string, parents: string[] = [], status: DashboardNode["status"] = "unmapped"): DashboardNode {
  return {
    id: slug, title: slug, slug, grade_equivalent: 6, subject_id: "math", tier: "middle_school", irt_difficulty: 0,
    prerequisite_ids: parents, status, masteryProbability: 0, missedPrompts: ["Private evidence"],
  };
}

const nodes = [
  skill("goal", ["prep"]), skill("prep", ["middle"]), skill("middle", ["start"]), skill("start", ["known"], "gap"),
  skill("known", [], "mastered"), skill("next", ["goal"]),
  ...Array.from({ length: 7 }, (_, i) => skill("other-" + i)),
];
const saved = { target_node_id: "next", weekly_minutes: 60, started_at: "2026-12-11T00:00:00Z" };

function context(unavailable = false) {
  const fetch: typeof globalThis.fetch = async input => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("outclass_transfer_edges")) return Response.json([]);
    if (url.searchParams.get("user_id") !== "eq.me") return Response.json({}, { status: 403 });
    if (url.pathname.endsWith("outclass_learning_paths")) {
      return unavailable ? Response.json({ code: "PGRST205" }, { status: 404 }) : Response.json([saved]);
    }
    if (url.pathname.endsWith("outclass_user_skill_states")) return Response.json([{ skill_node_id: "known" }]);
    throw new Error("Unexpected request");
  };
  const db = createClient<Database>("https://outclass.test", "test-key", {
    global: { fetch }, auth: { autoRefreshToken: false, persistSession: false },
  });
  return { db, learner: "me", nodes, grades: { math: 6 }, profile: { current_grade: 6, focus_subjects: [] } };
}

describe("Otto study plans", () => {
  it("previews a personal goal at every supported pace using due reviews and earned bridges", async () => {
    const plan = await chatPlan({ ...context(), goalSlug: "goal", weeklyMinutes: 20 });
    expect(plan).toMatchObject({ learner: "me", weeklyMinutes: 20, available: true, saved,
      goal: { slug: "goal", mastered: 1, total: 5, first: { href: "/review/known" } } });
    expect(plan!.goal.steps.map(s => s.kind)).toEqual(["review", "lesson", "practice"]);
    expect(plan!.goal.pace[20]).toEqual({ weeks: 3, firstWeek: 12, count: 2 });
    expect(plan!.goal.pace[60]).toEqual({ weeks: 1, firstWeek: 42, count: 5 });
    for (const value of weeklyPaces) expect(plan!.goal.pace[value].firstWeek).toBeLessThanOrEqual(value);
    expect(plan!.alternatives).toHaveLength(4);
    expect(plan!.alternatives[0].slug).toBe("next");
    expect(JSON.stringify(plan)).not.toContain("Private evidence");
  });

  it("keeps a later starting check separate from the first week and protects known gaps", async () => {
    const fresh = nodes.map(node => ({ ...node, status: "unmapped" as const }));
    const input = { ...context(), nodes: fresh, grades: { math: 9 }, weeklyMinutes: 20 };
    const plan = await chatPlan(input);
    expect(plan!.goal.steps.map(step => step.title)).toEqual(["known", "start", "middle"]);
    expect(plan!.goal.first?.href).toBe("/learn/check/known");
    expect(plan!.goal.shortcut).toEqual({ title: "goal", minutes: 4, href: "/learn/check/goal" });
    expect(JSON.stringify(plan)).not.toContain("Private evidence");
    expect((await chatPlan({ ...input, nodes }))!.goal.shortcut).toBeUndefined();
    expect((await chatPlan({ ...input, grades: { math: 0 } }))!.goal.shortcut).toBeUndefined();
  });

  it("resumes a saved goal and does not invent skills for an invalid request", async () => {
    expect(await chatPlan(context())).toMatchObject({ weeklyMinutes: 60, goal: { slug: "next" } });
    expect(await chatPlan({ ...context(), goalSlug: "made-up" })).toBeUndefined();
    expect(await chatPlan({ ...context(), nodes: [skill("cycle", ["cycle"])], goalSlug: "cycle" })).toBeUndefined();
    expect(await chatPlan({ ...context(), nodes: [] })).toBeUndefined();
  });

  it("allows previews but never a blind replacement after a failed preference read", async () => {
    const plan = await chatPlan({ ...context(true), goalSlug: "goal" });
    expect(plan).toMatchObject({ saved: null, available: false, weeklyMinutes: 40 });
  });
});
