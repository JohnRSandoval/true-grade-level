import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassSession } from "@/lib/outclass/auth";
import type { Database } from "@/lib/outclass/types";
import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassAuthOrigin: vi.fn(), getOutclassHost: async () => true, getOutclassSession: vi.fn(),
}));
vi.mock("@/lib/outclass/admin", () => ({ createOutclassAdminClient: vi.fn() }));

const learner = "10000000-752f-4b15-a433-a6c162a627b9";
const goal = "20000000-752f-4b15-a433-a6c162a627b9";
const other = "30000000-752f-4b15-a433-a6c162a627b9";
const broken = "40000000-752f-4b15-a433-a6c162a627b9";
const request = { learner, goal, minutes: 20, expected: null, replace: false };

function post(body: object) {
  return POST(new NextRequest("https://outclass.test/path/chat", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
}

let row: Record<string, unknown> | null;
let writes: number;

beforeEach(() => {
  row = null;
  writes = 0;
  vi.mocked(getOutclassAuthOrigin).mockResolvedValue("https://outclass.test");
  vi.mocked(getOutclassSession).mockResolvedValue({ status: "verified", learnerId: learner } as Awaited<ReturnType<typeof getOutclassSession>>);
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("outclass_skill_nodes")) return Response.json([goal, other, broken].map(id => ({
      id, title: id, slug: id, subject_id: "math", grade_equivalent: 7, tier: "middle_school",
      irt_difficulty: 0, prerequisite_ids: id === broken ? [broken] : [],
    })));
    if (!url.pathname.endsWith("outclass_learning_paths")) throw new Error("Unexpected database write");
    const values = JSON.parse(String(init?.body));
    if (init?.method === "POST" && row) return Response.json({ code: "23505" }, { status: 409 });
    if (init?.method === "PATCH") {
      for (const key of ["user_id", "target_node_id", "weekly_minutes", "started_at"]) {
        if (!row || url.searchParams.get(key) !== "eq." + row[key]) return Response.json([]);
      }
    }
    writes++;
    row = { ...row, ...values };
    const { user_id: _id, ...saved } = row!;
    return Response.json([saved]);
  };
  vi.mocked(createOutclassAdminClient).mockReturnValue(createClient<Database>("https://outclass.test", "test-key", {
    global: { fetch }, auth: { autoRefreshToken: false, persistSession: false },
  }));
});

describe("saving a learning path from chat", () => {
  it("validates the active learner, origin, pace and prerequisite graph before writing", async () => {
    vi.mocked(getOutclassAuthOrigin).mockResolvedValueOnce(null);
    expect((await post(request)).status).toBe(403);
    vi.mocked(getOutclassSession).mockResolvedValueOnce({ status: "signed-out" });
    expect((await post(request)).status).toBe(401);
    expect((await post({ ...request, learner: other })).status).toBe(403);
    expect((await post({ ...request, minutes: 45 })).status).toBe(400);
    expect((await post({ ...request, goal: broken })).status).toBe(400);
    expect((await post({ ...request, goal: learner })).status).toBe(400);
    expect(writes).toBe(0);
  });

  it("preserves start date for pace changes and requires confirmation for a new goal", async () => {
    const first = await post(request);
    expect(first.status).toBe(200);
    const { saved } = await first.json();
    expect(row).toMatchObject({ user_id: learner, target_node_id: goal, weekly_minutes: 20 });
    const changed = await post({ ...request, minutes: 90, expected: saved });
    const newer = (await changed.json()).saved;
    expect(newer).toEqual({ ...saved, weekly_minutes: 90 });
    const edit = { ...request, goal: other, expected: newer };
    expect((await post(edit)).status).toBe(400);
    expect((await post({ ...edit, replace: true })).status).toBe(200);
    expect(row).toMatchObject({ user_id: learner, target_node_id: other });
    expect(writes).toBe(3);
  });

  it("does not overwrite a newer save from another card or another tab", async () => {
    const { saved } = await (await post(request)).json();
    expect((await post({ ...request, minutes: 90 })).status).toBe(409);
    expect((await post({ ...request, expected: saved, minutes: 60 })).status).toBe(200);
    expect((await post({ ...request, expected: saved, goal: other, replace: true })).status).toBe(409);
    expect(row).toMatchObject({ target_node_id: goal, weekly_minutes: 60 });
    expect(writes).toBe(2);
  });
});
