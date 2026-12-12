import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import type { Database } from "../types";
import { readPath, savedPath, savePath } from "./store";

vi.mock("server-only", () => ({}));

function database(fetch: typeof globalThis.fetch) {
  return createClient<Database>("https://outclass.test", "test-key", {
    global: { fetch }, auth: { autoRefreshToken: false, persistSession: false },
  });
}

it("saves only preferences for the selected learner and preserves the start date across pace changes", async () => {
  const rows = new Map<string, Record<string, unknown>>();
  const db = database(async (input, init) => {
    const url = new URL(String(input));
    expect(url.pathname).toBe("/rest/v1/outclass_learning_paths");
    if (init?.method === "POST") {
      const saved = JSON.parse(String(init.body));
      expect(url.searchParams.get("on_conflict")).toBe("user_id");
      expect(Object.keys(saved).sort()).toEqual(["started_at", "target_node_id", "user_id", "weekly_minutes"]);
      rows.set(saved.user_id, saved);
      return new Response(null, { status: 201 });
    }
    const id = url.searchParams.get("user_id")!.slice(3);
    return Response.json(rows.has(id) ? [rows.get(id)] : []);
  });
  expect(await savePath(db, "child-a", "equations", 20)).toBe(true);
  const first = await savedPath(db, "child-a");
  expect(first?.target_node_id).toBe("equations");
  expect(await savePath(db, "child-a", "equations", 60)).toBe(true);
  expect(await savedPath(db, "child-a")).toMatchObject({ started_at: first!.started_at, weekly_minutes: 60 });
  expect(await savedPath(db, "child-b")).toBeNull();
});

it("keeps the dashboard available when storage cannot load and blocks a blind overwrite", async () => {
  const db = database(async () => Response.json({ code: "PGRST205" }, { status: 404 }));
  expect(await savedPath(db, "kid")).toBeNull();
  expect(await readPath(db, "kid")).toMatchObject({ available: false });
  expect(await savePath(db, "kid", "skill", 40)).toBe(false);
});
