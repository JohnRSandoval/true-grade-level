import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { diagnosticGrades } from "./dashboard";
import { latestMeasuredMap, mergeMeasuredMaps } from "./latest-map";
import type { Database } from "./types";

function database(fetch: typeof globalThis.fetch) {
  return createClient<Database>("https://outclass.test", "test-key", {
    global: { fetch }, auth: { autoRefreshToken: false, persistSession: false },
  });
}

function session(grades: Record<string, number | null>, date = "2026-11-01") {
  return {
    completed_at: date,
    subject_scores_json: Object.fromEntries(Object.entries(grades).map(([id, grade_equivalent]) => [id, { grade_equivalent }])),
  };
}

it("uses the newest measurement for each subject and keeps kindergarten and skipped grades distinct", () => {
  const latest = session({ math: 11, reading: null }, "2026-12-11");
  const older = [session({ math: 8, reading: 0, writing: 20 }), session({ reading: 5, science: 9 })];
  const merged = mergeMeasuredMaps(latest, older);
  expect(merged.completed_at).toBe(latest.completed_at);
  expect(diagnosticGrades(merged)).toEqual({ math: 11, reading: 0, science: 9, writing: null, arts: null, engineering: null });
  expect(latest).toEqual(session({ math: 11, reading: null }, "2026-12-11"));
});

it("looks past a full page of single-subject checks for the same learner, excluding sprint imports", async () => {
  const requests: URLSearchParams[] = [];
  const recent = session({ math: 10 });
  const rows = [...Array.from({ length: 26 }, () => recent), session({ math: 6, reading: 4 })];
  const db = database(async input => {
    const q = new URL(String(input)).searchParams;
    requests.push(q);
    const offset = Number(q.get("offset"));
    return Response.json(rows.slice(offset, offset + Number(q.get("limit"))));
  });
  expect(diagnosticGrades(await latestMeasuredMap(db, "active-learner", recent))).toMatchObject({ math: 10, reading: 4 });
  expect(requests.map(q => q.get("offset"))).toEqual(["0", "24"]);
  for (const query of requests) {
    expect(query.get("user_id")).toBe("eq.active-learner");
    expect(query.get("status")).toBe("eq.completed");
    expect(query.get("duration_minutes")).toBe("neq.3");
    expect(query.get("order")).toBe("completed_at.desc,id.asc");
  }
});

it("skips history reads with no assessment or a complete current map", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  const db = database(fetch);
  const full = session({ reading: 0, math: 3, writing: 7, engineering: 10, arts: 8, science: 4 });
  expect(await latestMeasuredMap(db, "learner")).toBeUndefined();
  expect(await latestMeasuredMap(db, "learner", full)).toEqual(full);
  expect(fetch).not.toHaveBeenCalled();
});

it("keeps successful pages on an older-page error without logging personal data", async () => {
  const log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  try {
    const db = database(async input => new URL(String(input)).searchParams.get("offset") === "0"
      ? Response.json(Array.from({ length: 24 }, () => session({ science: 4 })))
      : Response.json({ code: "42501", message: "Database error for private-learner" }, { status: 403 }));
    const map = await latestMeasuredMap(db, "private-learner", session({ math: 9 }));
    expect(diagnosticGrades(map)).toMatchObject({ math: 9, science: 4, reading: null });
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith("Outclass could not load older assessments. Using available subject scores.");
  } finally {
    log.mockRestore();
  }
});
