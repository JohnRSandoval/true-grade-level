import { describe, expect, it } from "vitest";
import { needsGuardian, onboardingSchema, readDuration } from "./onboarding";

const choices = {
  schoolStatus: "high_school", currentGrade: 10, age: "13_plus",
  primaryGoal: "fill_gaps", focusSubjects: ["math", "writing"], duration: 15,
  importSlug: null, guardianApproval: false,
};

describe("Outclass onboarding", () => {
  it("validates the school stage, grade, and distinct subject choices", () => {
    expect(onboardingSchema.safeParse(choices).success).toBe(true);
    expect(onboardingSchema.safeParse({ ...choices, currentGrade: 7 }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...choices, focusSubjects: ["math", "math"] }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...choices, focusSubjects: [] }).success).toBe(false);
  });

  it("requires explicit guardian approval for middle school or a learner under 13", () => {
    const middle = { ...choices, schoolStatus: "middle_school", currentGrade: 6, age: null };
    expect(needsGuardian("middle_school", "13_plus")).toBe(true);
    expect(onboardingSchema.safeParse(middle).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...middle, guardianApproval: true }).success).toBe(true);
    expect(onboardingSchema.safeParse({ ...choices, age: "under_13" }).success).toBe(false);
  });

  it("stores kindergarten as zero and college year six as 18", () => {
    const elementary = { ...choices, schoolStatus: "elementary", currentGrade: 0, age: null };
    expect(onboardingSchema.safeParse(elementary).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...elementary, guardianApproval: true }).success).toBe(true);
    expect(onboardingSchema.safeParse({ ...choices, schoolStatus: "college", currentGrade: 18 }).success).toBe(true);
    expect(onboardingSchema.safeParse({ ...choices, schoolStatus: "college", currentGrade: 19 }).success).toBe(false);
    expect(onboardingSchema.parse({ ...elementary, schoolStatus: "elementary_school", guardianApproval: true })
      .schoolStatus).toBe("elementary");
  });

  it.each([10, 15, 30, 60])("accepts the %i-minute handoff", duration => {
    expect(readDuration(String(duration))).toBe(duration);
    expect(readDuration("unsupported")).toBeUndefined();
  });
});
