import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { getOutclassAuthOrigin, getOutclassSession } from "@/lib/outclass/auth";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import type { Database } from "@/lib/outclass/types";
import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/outclass/admin", () => ({ createOutclassAdminClient: vi.fn() }));
vi.mock("@/lib/outclass/auth", () => ({
  getOutclassAuthOrigin: vi.fn(), getOutclassHost: async () => false, getOutclassSession: vi.fn(),
  outclassAuthRedirect: (location: string) => new Response(null, { status: 303, headers: { location } }),
}));

const goal = "9ca57045-4b3d-4ef5-b6ee-31db5067d7be";
function request(learner = "child", minutes = "40") {
  return new NextRequest("https://outclass.test/outclass/path/save", {
    method: "POST", body: new URLSearchParams({ learner, goal, minutes }),
  });
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getOutclassSession).mockResolvedValue({ status: "verified", learnerId: "child" } as Awaited<ReturnType<typeof getOutclassSession>>);
  vi.mocked(getOutclassAuthOrigin).mockResolvedValue("https://outclass.test");
});

it("rejects an invalid origin, stale learner tab or unsupported workload before admin access", async () => {
  vi.mocked(getOutclassAuthOrigin).mockResolvedValueOnce(null);
  expect((await POST(request())).status).toBe(403);
  expect((await POST(request("sibling"))).headers.get("location")).toContain("notice=changed");
  expect((await POST(request("child", "2"))).headers.get("location")).toContain("notice=invalid");
  expect(createOutclassAdminClient).not.toHaveBeenCalled();
});

it("uses the active learner and returns to the branded or prefixed path after saving", async () => {
  let row;
  const fetch: typeof globalThis.fetch = async (url, init) => {
    if (String(url).includes("outclass_skill_nodes")) return Response.json([{ subject_id: "math" }]);
    if (init?.method === "POST") {
      row = JSON.parse(String(init.body));
      return new Response(null, { status: 201 });
    }
    return Response.json([]);
  };
  vi.mocked(createOutclassAdminClient).mockReturnValue(createClient<Database>("https://outclass.test", "test", {
    global: { fetch }, auth: { autoRefreshToken: false, persistSession: false },
  }));
  expect((await POST(request())).headers.get("location")).toBe("/outclass/path?notice=saved");
  expect(row).toMatchObject({ user_id: "child", target_node_id: goal, weekly_minutes: 40 });
});
