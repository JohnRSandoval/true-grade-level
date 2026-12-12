import { describe, expect, it } from "vitest";
import {
  DIAGNOSTIC_LEASE_MS, diagnosticBudgets, diagnosticClockRunning, diagnosticTierRising, elapsedDiagnosticTime,
  initialDiagnosticTheta, itemInformation, nextDiagnosticSubject, selectAdaptiveItem, settleDiagnosticClock,
  shouldTakeDiagnosticBreak, subjectEstimates, updateDiagnosticTheta, type AdaptiveItem, type Evidence,
} from "./adaptive";
import { gradeToPriorTheta } from "./grades";

const attempt: Evidence = {
  item_id: "reading-1", skill_node_id: "reading-skill", subject: "reading", tier: "middle_school",
  difficulty: 0, choice: 1, correct: true,
};

describe("Outclass diagnostic pacing and calibration", () => {
  it("covers six subjects with the configured budgets and adds two focus items only to Standard", () => {
    expect(Object.values(diagnosticBudgets(10, ["math"]))).toEqual([3, 3, 3, 3, 3, 3]);
    const standard = diagnosticBudgets(15, ["math", "reading", "reading"]);
    expect(Object.values(standard)).toEqual([7, 5, 7, 5, 5, 5]);
    expect(Object.values(diagnosticBudgets(30, []))).toEqual([9, 9, 9, 9, 9, 9]);
    expect(Object.values(diagnosticBudgets(60, []))).toEqual([16, 16, 16, 16, 16, 16]);
    expect(nextDiagnosticSubject(standard, [])).toBe("reading");
    expect(nextDiagnosticSubject(standard, [attempt])).toBe("math");
  });

  it("anchors kindergarten and College Year 6 priors and blends limited imported evidence", () => {
    expect(initialDiagnosticTheta(0, {}).math).toBe(gradeToPriorTheta(0));
    expect(initialDiagnosticTheta(18, {}).math).toBe(gradeToPriorTheta(18));
    const withImport = initialDiagnosticTheta(0, { reading: 100 });
    expect(withImport.reading).toBeGreaterThan(withImport.math);
    expect(withImport.reading).toBeLessThan(-1.5);
    expect(initialDiagnosticTheta(null, { reading: null }).reading).toBe(0);
  });

  it("allows a plausible second correct answer to recover an early miss", () => {
    const afterMiss = updateDiagnosticTheta(0, -0.4, false, 0);
    const recovered = updateDiagnosticTheta(afterMiss, -0.55, true, 1);
    expect(afterMiss).toBeLessThan(0);
    expect(recovered).toBeGreaterThan(0);
    expect(updateDiagnosticTheta(2.9, 3, true, 1)).toBe(3);
    expect(updateDiagnosticTheta(-2.9, -3, false, 1)).toBe(-3);
  });

  it("separates skips from evidence and computes uncertainty per subject", () => {
    const priors = initialDiagnosticTheta(9, {});
    const skipped = subjectEstimates(priors, [{ ...attempt, choice: null, correct: null }]);
    expect(skipped.reading).toMatchObject({
      theta: 0, grade_equivalent: null, observed_count: 1, answered_count: 0, correct_count: 0,
    });
    const scored = subjectEstimates(priors, [attempt]);
    expect(scored.reading.theta).toBeGreaterThan(0);
    expect(scored.reading.standard_error).toBeLessThan(skipped.reading.standard_error);
    expect(scored.math).toEqual(skipped.math);
  });

  it("prioritizes grade on the first item and then chooses high-information unseen items", () => {
    const items: AdaptiveItem[] = [
      { id: "reading-1", skillNodeId: "reading-skill", grade: 10, tier: "high_school", difficulty: 0 },
      { id: "reading-near", skillNodeId: "near", grade: 1, tier: "elementary", difficulty: -2.2 },
      { id: "reading-next", skillNodeId: "next", grade: 11, tier: "high_school", difficulty: 0.2 },
      { id: "reading-later", skillNodeId: "later", grade: 14, tier: "college", difficulty: 1.7 },
    ];
    expect(selectAdaptiveItem(items, 0, 0, [], 10)?.id).toBe("reading-near");
    expect(itemInformation(0, 0.2)).toBeGreaterThan(itemInformation(0, 1.7));
    expect(selectAdaptiveItem(items, 0, 10, [attempt], 10)?.id).toBe("reading-next");
    expect(diagnosticTierRising("elementary", "middle_school")).toBe(true);
    expect(diagnosticTierRising("college", "high_school")).toBe(false);
  });
});

describe("Outclass diagnostic active clock", () => {
  it("charges active time through the pause event and leaves it unchanged while hidden", () => {
    const clock = { elapsedMs: 3000, activeSinceMs: 1000 };
    const paused = settleDiagnosticClock(clock, 4000, false);
    expect(paused).toEqual({ elapsedMs: 6000, activeSinceMs: null });
    expect(elapsedDiagnosticTime(paused, 100_000)).toBe(6000);
    expect(diagnosticClockRunning(paused, 100_000)).toBe(false);
  });

  it("counts only one lease when a heartbeat goes missing", () => {
    const clock = { elapsedMs: 3000, activeSinceMs: 1000 };
    expect(diagnosticClockRunning(clock, 180_000)).toBe(false);
    expect(elapsedDiagnosticTime(clock, 180_000)).toBe(3000 + DIAGNOSTIC_LEASE_MS);
  });

  it("continues accumulating active time for as long as heartbeats arrive", () => {
    let clock = { elapsedMs: 0, activeSinceMs: 0 as number | null };
    for (let now = 9_000; now <= 7_200_000; now += 9_000) {
      clock = settleDiagnosticClock(clock, now, diagnosticClockRunning(clock, now));
    }
    expect(clock).toEqual({ elapsedMs: 7_200_000, activeSinceMs: 7_200_000 });
  });

  it("offers one break at each full-spectrum checkpoint before the end", () => {
    expect(shouldTakeDiagnosticBreak(60, 24, 0)).toBe(true);
    expect(shouldTakeDiagnosticBreak(60, 24, 24)).toBe(false);
    expect(shouldTakeDiagnosticBreak(60, 48, 24)).toBe(true);
    expect(shouldTakeDiagnosticBreak(60, 72, 48)).toBe(true);
    expect(shouldTakeDiagnosticBreak(60, 96, 72)).toBe(false);
    expect(shouldTakeDiagnosticBreak(30, 24, 0)).toBe(false);
  });
});
