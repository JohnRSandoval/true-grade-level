import { describe, expect, it } from "vitest";
import { diagnosticBudgets, nextDiagnosticSubject } from "./adaptive";
import { dashboardBadgeProgress, dashboardGrades, peakGradeDelta } from "./dashboard";
import { masteryPolygon } from "./mastery-chart";
import { publicMapSchema } from "./public-map";
import { assessmentSubjects, outclassSubjectTitle, starterSubjects } from "./subjects";

describe("Outclass subject catalog", () => {
  const catalog = [
    { id: "history", title: "History" },
    { id: "math", title: "Mathematics" },
  ];

  it("takes titles and order from the catalog while limiting assessment to supported subjects", () => {
    expect(assessmentSubjects(catalog)).toEqual([{ id: "math", title: "Mathematics" }]);
    expect(outclassSubjectTitle(catalog, "math")).toBe("Mathematics");
    expect(outclassSubjectTitle(catalog, "writing")).toBe("Writing");
    const budget = diagnosticBudgets(15, ["math", "writing"], assessmentSubjects(catalog).map(({ id }) => id));
    expect(budget).toMatchObject({ math: 7, writing: 0 });
    expect(nextDiagnosticSubject(budget, [])).toBe("math");
  });

  it("maps available subject axes independently of legacy assessment and badge data", () => {
    const session = { completed_at: null, subject_scores_json: {
      math: { grade_equivalent: 8 },
      writing: { grade_equivalent: 12 },
    } };
    const grades = dashboardGrades([], session, catalog);
    expect(Object.entries(grades)).toEqual([["history", null], ["math", 8]]);
    expect(peakGradeDelta(grades, 5)).toEqual({ subject: "math", delta: 3 });
    expect(dashboardBadgeProgress([], [session], 0, null, catalog)["polymath-explorer"]).toEqual({ value: 1, target: 1 });
    expect(publicMapSchema.safeParse({ grades, peakDelta: null, velocity: 0 }).success).toBe(true);
  });

  it("draws a polygon with a point for each actual axis", () => {
    const extra = [...starterSubjects, catalog[0]];
    const points = masteryPolygon(extra.map(() => 1)).split(" ");
    expect(points).toHaveLength(extra.length);
    expect(new Set(points).size).toBe(extra.length);
  });
});
