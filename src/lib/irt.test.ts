import { describe, expect, it } from "vitest";
import {
  buildDeepDiveQueue,
  previewNextUnseenQuestion,
} from "./buildDeepDiveQueue";
import {
  advanceAdaptiveState,
  compareProfiles,
  createInitialAdaptiveState,
  estimateDomainTheta,
  evaluateDiagnosticSession,
  selectNextQuestion,
  thetaToScore,
  validateQuestionBankIntegrity,
} from "./irt";
import { DOMAIN_ORDER, QUESTIONS_BY_DOMAIN } from "./questions";
import { buildChallengeSharePayload } from "./shareResult";

describe("48-Item Calibrated Question Bank", () => {
  it("passes full structural integrity checks across all 4 axes", () => {
    const check = validateQuestionBankIntegrity();
    expect(check.ok).toBe(true);
    expect(check.totalQuestions).toBe(48);
    expect(check.errors).toEqual([]);
    for (const d of DOMAIN_ORDER) {
      expect(check.countsByDomain[d]).toBe(12);
    }
  });
});

describe("Adaptive 3-Minute Sprint Engine", () => {
  it("serves exactly 12 unique items (3 per domain) and steps up on correct, down on incorrect", () => {
    let state = createInitialAdaptiveState("sprint_12");
    const servedIds: string[] = [];
    const perDomainHist = {
      quantitative_math: [] as Array<{
        irtDifficulty: number;
        irtDiscrimination: number;
        isCorrect: boolean;
      }>,
      systems_and_cs: [] as Array<{
        irtDifficulty: number;
        irtDiscrimination: number;
        isCorrect: boolean;
      }>,
      verbal_and_rhetoric: [] as Array<{
        irtDifficulty: number;
        irtDiscrimination: number;
        isCorrect: boolean;
      }>,
      scientific_reasoning: [] as Array<{
        irtDifficulty: number;
        irtDiscrimination: number;
        isCorrect: boolean;
      }>,
    };

    const firstByDomain: Record<string, number> = {};
    const lastByDomain: Record<string, number> = {};

    while (true) {
      const q = selectNextQuestion(state);
      if (!q) break;
      servedIds.push(q.id);
      if (firstByDomain[q.domain] === undefined) {
        firstByDomain[q.domain] = q.irtDifficulty;
      }
      lastByDomain[q.domain] = q.irtDifficulty;

      // Ace Systems & CS, miss Verbal & Rhetoric to verify adaptive divergence
      const isCorrect = q.domain === "systems_and_cs" || q.domain === "quantitative_math";
      state = advanceAdaptiveState(state, q, isCorrect, perDomainHist[q.domain]);
      perDomainHist[q.domain].push({
        irtDifficulty: q.irtDifficulty,
        irtDiscrimination: q.irtDiscrimination,
        isCorrect,
      });
    }

    expect(servedIds.length).toBe(12);
    expect(new Set(servedIds).size).toBe(12);

    // Correct streak climbs to college-level difficulty (> 1.4)
    expect(lastByDomain.systems_and_cs).toBeGreaterThan(1.3);
    expect(lastByDomain.quantitative_math).toBeGreaterThan(1.3);
    // Miss streak drops to middle-school difficulty (< -1.0)
    expect(lastByDomain.verbal_and_rhetoric).toBeLessThan(-1.0);
    expect(lastByDomain.scientific_reasoning).toBeLessThan(-1.0);
  });

  it("supports full 48-question deep diagnostic mode", () => {
    let state = createInitialAdaptiveState("deep_48");
    let count = 0;
    while (true) {
      const q = selectNextQuestion(state);
      if (!q) break;
      count += 1;
      state = advanceAdaptiveState(state, q, count % 2 === 0, []);
    }
    expect(count).toBe(48);
  });
});

describe("2PL IRT EAP Scoring & Spiky Profile Insights", () => {
  it("monotonically rewards harder correct answers over easier ones", () => {
    const easyOnly = estimateDomainTheta([
      { irtDifficulty: -1.6, irtDiscrimination: 1.2, isCorrect: true },
      { irtDifficulty: -1.2, irtDiscrimination: 1.3, isCorrect: true },
      { irtDifficulty: -0.8, irtDiscrimination: 1.3, isCorrect: false },
    ]);

    const hardAllCorrect = estimateDomainTheta([
      { irtDifficulty: 0.1, irtDiscrimination: 1.45, isCorrect: true },
      { irtDifficulty: 0.85, irtDiscrimination: 1.5, isCorrect: true },
      { irtDifficulty: 1.75, irtDiscrimination: 1.65, isCorrect: true },
    ]);

    expect(hardAllCorrect.theta).toBeGreaterThan(easyOnly.theta + 1.0);
    expect(thetaToScore(hardAllCorrect.theta)).toBeGreaterThan(
      thetaToScore(easyOnly.theta) + 25,
    );
  });

  it("detects high spikiness, transfer bridges, and friend complementarity", () => {
    const spikyA = evaluateDiagnosticSession({
      slug: "test-a",
      displayName: "Alex",
      mode: "sprint_12",
      responses: [
        // High CS & Math
        ...QUESTIONS_BY_DOMAIN.systems_and_cs.slice(7, 10).map((q) => ({
          questionId: q.id,
          selectedIndex: q.correctIndex,
          responseMs: 14000,
        })),
        ...QUESTIONS_BY_DOMAIN.quantitative_math.slice(7, 10).map((q) => ({
          questionId: q.id,
          selectedIndex: q.correctIndex,
          responseMs: 15000,
        })),
        // Low Verbal & Science
        ...QUESTIONS_BY_DOMAIN.verbal_and_rhetoric.slice(0, 3).map((q) => ({
          questionId: q.id,
          selectedIndex: (q.correctIndex + 1) % 4,
          responseMs: 20000,
        })),
        ...QUESTIONS_BY_DOMAIN.scientific_reasoning.slice(2, 5).map((q) => ({
          questionId: q.id,
          selectedIndex: (q.correctIndex + 1) % 4,
          responseMs: 20000,
        })),
      ],
    });

    const spikyB = evaluateDiagnosticSession({
      slug: "test-b",
      displayName: "Sam",
      mode: "sprint_12",
      responses: [
        // Low CS & Math
        ...QUESTIONS_BY_DOMAIN.systems_and_cs.slice(0, 3).map((q) => ({
          questionId: q.id,
          selectedIndex: (q.correctIndex + 1) % 4,
          responseMs: 22000,
        })),
        ...QUESTIONS_BY_DOMAIN.quantitative_math.slice(0, 3).map((q) => ({
          questionId: q.id,
          selectedIndex: (q.correctIndex + 1) % 4,
          responseMs: 22000,
        })),
        // High Verbal & Science
        ...QUESTIONS_BY_DOMAIN.verbal_and_rhetoric.slice(7, 10).map((q) => ({
          questionId: q.id,
          selectedIndex: q.correctIndex,
          responseMs: 14000,
        })),
        ...QUESTIONS_BY_DOMAIN.scientific_reasoning.slice(7, 10).map((q) => ({
          questionId: q.id,
          selectedIndex: q.correctIndex,
          responseMs: 14000,
        })),
      ],
    });

    expect(spikyA.spikinessIndex).toBeGreaterThan(5.0);
    expect(spikyA.transferBridges.length).toBeGreaterThanOrEqual(2);
    expect(["systems_and_cs", "quantitative_math"]).toContain(spikyA.topDomain);
    expect(["verbal_and_rhetoric", "scientific_reasoning"]).toContain(spikyA.gapDomain);

    const cmp = compareProfiles(spikyA, spikyB);
    expect(cmp.complementarityScore).toBeGreaterThan(70);
    expect(cmp.combinedCeilingScore).toBeGreaterThan(spikyA.overallScore + 15);
  });
});

describe("Deep Dive Resume Queue & Viral Share Helpers", () => {
  it("skips the 12 answered sprint items and serves only the remaining 36 unique items", () => {
    // Run a 12-item sprint first
    let sprintState = createInitialAdaptiveState("sprint_12");
    const sprintResponses: Array<{
      questionId: string;
      selectedIndex: number;
      responseMs: number;
    }> = [];

    while (true) {
      const q = selectNextQuestion(sprintState);
      if (!q) break;
      sprintResponses.push({
        questionId: q.id,
        selectedIndex: q.correctIndex,
        responseMs: 12000,
      });
      sprintState = advanceAdaptiveState(sprintState, q, true, []);
    }

    expect(sprintResponses.length).toBe(12);

    const resumed = buildDeepDiveQueue(sprintResponses);
    expect(resumed.alreadyAnsweredCount).toBe(12);
    expect(resumed.remainingCount).toBe(36);

    const priorIds = new Set(sprintResponses.map((r) => r.questionId));
    let state = resumed.initialState;
    const remainingIds: string[] = [];

    while (true) {
      const q = previewNextUnseenQuestion(state);
      if (!q) break;
      expect(priorIds.has(q.id)).toBe(false);
      remainingIds.push(q.id);
      state = advanceAdaptiveState(state, q, true, []);
    }

    expect(remainingIds.length).toBe(36);
    expect(new Set([...priorIds, ...remainingIds]).size).toBe(48);
  });

  it("formats punchy single and friend-vs-friend viral share copy", () => {
    const profileA = evaluateDiagnosticSession({
      slug: "maya-123",
      displayName: "Maya Lin",
      mode: "sprint_12",
      responses: [
        ...QUESTIONS_BY_DOMAIN.systems_and_cs.slice(7, 10).map((q) => ({
          questionId: q.id,
          selectedIndex: q.correctIndex,
          responseMs: 12000,
        })),
        ...QUESTIONS_BY_DOMAIN.verbal_and_rhetoric.slice(0, 3).map((q) => ({
          questionId: q.id,
          selectedIndex: (q.correctIndex + 1) % 4,
          responseMs: 18000,
        })),
      ],
    });

    const single = buildChallengeSharePayload({
      origin: "https://spiky.app",
      primary: profileA,
    });
    expect(single.text).toContain("Bet you can't beat my shape:");
    expect(single.url).toBe("https://spiky.app/?challenge=maya-123");

    const middleSchoolProdigy = evaluateDiagnosticSession({
      slug: "kid-123",
      displayName: "Leo",
      mode: "sprint_12",
      learnerStage: "middle_school",
      responses: [
        ...QUESTIONS_BY_DOMAIN.systems_and_cs.slice(8, 11).map((q) => ({
          questionId: q.id,
          selectedIndex: q.correctIndex,
          responseMs: 11000,
        })),
        ...QUESTIONS_BY_DOMAIN.verbal_and_rhetoric.slice(0, 3).map((q) => ({
          questionId: q.id,
          selectedIndex: (q.correctIndex + 1) % 4,
          responseMs: 18000,
        })),
      ],
    });
    expect(middleSchoolProdigy.learnerStage).toBe("middle_school");
    expect(middleSchoolProdigy.yearsAheadFlex).not.toBeNull();
    expect(middleSchoolProdigy.yearsAheadFlex?.yearsAhead).toBeGreaterThanOrEqual(5);
    expect(middleSchoolProdigy.yearsAheadFlex?.headline).toContain(
      "Middle Schooler · +",
    );
    expect(middleSchoolProdigy.archetype.title).toBe("The Systems Hacker");

    const selfTaughtBuilder = evaluateDiagnosticSession({
      slug: "builder-123",
      displayName: "Sam",
      mode: "sprint_12",
      learnerStage: "self_taught",
      responses: [
        ...QUESTIONS_BY_DOMAIN.systems_and_cs.slice(8, 11).map((q) => ({
          questionId: q.id,
          selectedIndex: q.correctIndex,
          responseMs: 11000,
        })),
      ],
    });
    expect(selfTaughtBuilder.learnerStage).toBe("self_taught");
    expect(selfTaughtBuilder.yearsAheadFlex).toBeNull();
  });
});
