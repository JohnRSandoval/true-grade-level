import { describe, expect, it } from "vitest";
import { hasOutclassPassword, newPasswordError, summarizeDiagnostic } from "./profile";

describe("Outclass profile details", () => {
  it("weights accuracy by scored answers and preserves unmapped axes", () => {
    const row = summarizeDiagnostic({
      id: "9b1cc4b7-7e25-4bec-922c-fc0a44f04277", completed_at: "2026-12-01T16:00:00Z", duration_minutes: 30,
      subject_scores_json: {
        reading: { grade_equivalent: 7.3, answered_count: 2, correct_count: 2 },
        math: { grade_equivalent: 10.2, answered_count: 8, correct_count: 4 },
        writing: { grade_equivalent: null, answered_count: 0, correct_count: 0 },
        arts: { grade_equivalent: 29, answered_count: 2, correct_count: 3 },
      },
    });
    expect(row.accuracy).toEqual({ correct: 6, answered: 10 });
    expect(row.peakGrade).toBe(10.2);
    expect(row.grades).toMatchObject({ math: 10.2, reading: 7.3, writing: null, arts: null });
  });

  it("handles completed diagnostic rows captured before score counts were recorded", () => {
    const row = summarizeDiagnostic({
      id: "9b1cc4b7-7e25-4bec-922c-fc0a44f04277", completed_at: "2026-12-01T16:00:00Z", duration_minutes: 10,
      subject_scores_json: { math: { grade_equivalent: 4 } },
    });
    expect(row.accuracy).toBeNull();
    expect(row.peakGrade).toBe(4);
  });

  it("offers password changes only when an email identity is linked", () => {
    expect(hasOutclassPassword({ provider: "email" })).toBe(true);
    expect(hasOutclassPassword({ provider: "google", providers: ["google", "email"] })).toBe(true);
    expect(hasOutclassPassword({ provider: "google", providers: ["google"] })).toBe(false);
    expect(hasOutclassPassword(undefined)).toBe(false);
    expect(newPasswordError("7-or-no", "7-or-no")).toMatch(/at least 8/);
    expect(newPasswordError("long-enough", "different")).toMatch(/don’t match/);
    expect(newPasswordError("long-enough", "long-enough")).toBeNull();
  });
});
