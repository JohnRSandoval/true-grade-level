import { describe, expect, it } from "vitest";
import { canReviewWork } from "./policy";

const profile = {
  account_role: "learner", school_status: "high_school", parent_email: null, guardian_verified_at: null,
} as const;

describe("photographed schoolwork access", () => {
  it.each(["high_school", "college", "out_of_school"] as const)("allows an independent %s learner", school_status => {
    expect(canReviewWork({ ...profile, school_status }, false)).toBe(true);
  });

  it("blocks managed accounts even when the school level would otherwise qualify", () => {
    expect(canReviewWork(profile, true)).toBe(false);
    expect(canReviewWork({ ...profile, account_role: "guardian" }, false)).toBe(false);
    expect(canReviewWork({ ...profile, parent_email: "guardian@example.test" }, false)).toBe(false);
    expect(canReviewWork({ ...profile, guardian_verified_at: "2026-01-01T00:00:00Z" }, false)).toBe(false);
  });

  it("requires a profile and a known eligible school level", () => {
    expect(canReviewWork(null, false)).toBe(false);
    for (const school_status of ["elementary", "middle_school", null] as const) {
      expect(canReviewWork({ ...profile, school_status }, false)).toBe(false);
    }
  });
});
