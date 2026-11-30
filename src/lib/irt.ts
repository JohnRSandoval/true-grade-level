import {
  ALL_QUESTIONS,
  DOMAIN_META,
  DOMAIN_ORDER,
  QUESTION_BANK,
  QUESTION_BY_ID,
  QUESTIONS_BY_DOMAIN,
  type CalibratedQuestion,
  type DiagnosticMode,
  type DomainId,
  type TierId,
} from "./questions";

export interface SubmittedResponseInput {
  questionId: string;
  selectedIndex: number;
  responseMs: number;
}

export interface EvaluatedResponse {
  stepIndex: number;
  questionId: string;
  domain: DomainId;
  tier: TierId;
  gradeEquivalent: string;
  subSkill: string;
  prompt: string;
  options: [string, string, string, string];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  responseMs: number;
  targetSeconds: number;
  irtDifficulty: number;
  irtDiscrimination: number;
  thetaBefore: number;
  thetaAfter: number;
  explanation: string;
  transferHook: string;
}

export interface DomainScore {
  domain: DomainId;
  label: string;
  shortLabel: string;
  theta: number;
  standardError: number;
  score: number; // 0..100 normalized
  gradeEquivalent: string;
  gradeNumeric: number; // 6..15 (13=Col Yr1, 14=Col Yr2, 15=Col Yr3+)
  tier: TierId;
  answeredCount: number;
  correctCount: number;
  accuracy: number; // 0..1
  averageResponseMs: number;
  paceLabel: "Rapid" | "Balanced" | "Deliberate";
  peakSubSkill: string;
  frontierSubSkill: string;
}

export interface TransferBridge {
  id: string;
  fromDomain: DomainId;
  fromLabel: string;
  toDomain: DomainId;
  toLabel: string;
  targetSubSkill: string;
  targetGrade: string;
  transferHook: string;
  whyItClicks: string;
  lockedPreview?: boolean;
}

export interface SpikyArchetype {
  id: string;
  title: string;
  tagline: string;
  summary: string;
}

export type LearnerStage =
  | "middle_school"
  | "high_school"
  | "college"
  | "self_taught";

export const LEARNER_STAGE_LABELS: Record<LearnerStage, string> = {
  middle_school: "Middle School",
  high_school: "High School",
  college: "College",
  self_taught: "Self-Taught / Working",
};

export interface YearsAheadFlex {
  stage: LearnerStage;
  stageLabel: string;
  yearsAhead: number;
  domain: DomainId;
  headline: string;
}

export interface DiagnosticResult {
  slug: string;
  displayName: string;
  mode: DiagnosticMode;
  learnerStage?: LearnerStage | null;
  yearsAheadFlex?: YearsAheadFlex | null;
  challengedBySlug?: string | null;
  createdAt: string;
  totalQuestions: number;
  correctCount: number;
  durationSeconds: number;
  overallScore: number;
  spikinessIndex: number; // 0..10
  gradeSpreadLabel: string;
  topDomain: DomainId;
  gapDomain: DomainId;
  archetype: SpikyArchetype;
  domainScores: Record<DomainId, DomainScore>;
  transferBridges: TransferBridge[];
  responses: EvaluatedResponse[];
}

export interface AdaptiveState {
  mode: DiagnosticMode;
  targetItemsPerDomain: number;
  totalTargetItems: number;
  answeredIds: string[];
  perDomainTargetDifficulty: Record<DomainId, number>;
  perDomainAnsweredCount: Record<DomainId, number>;
  perDomainTheta: Record<DomainId, number>;
}

const THETA_MIN = -3.0;
const THETA_MAX = 3.0;
const QUADRATURE_POINTS = 121;
const PRIOR_SD = 1.15;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function irtProbability(
  theta: number,
  difficulty: number,
  discrimination: number,
): number {
  const z = clamp(discrimination * (theta - difficulty), -20, 20);
  return 1 / (1 + Math.exp(-z));
}

/**
 * 2PL Item Response Theory Expected A Posteriori (EAP) estimator.
 * Uses a 121-point quadrature grid over [-3.0, +3.0] with a Gaussian prior N(0, 1.15^2).
 */
export function estimateDomainTheta(
  items: Array<{
    irtDifficulty: number;
    irtDiscrimination: number;
    isCorrect: boolean;
  }>,
): { theta: number; standardError: number } {
  if (items.length === 0) {
    return { theta: 0, standardError: PRIOR_SD };
  }

  const step = (THETA_MAX - THETA_MIN) / (QUADRATURE_POINTS - 1);
  const logWeights: number[] = new Array(QUADRATURE_POINTS);
  const grid: number[] = new Array(QUADRATURE_POINTS);

  let maxLogW = -Infinity;

  for (let i = 0; i < QUADRATURE_POINTS; i++) {
    const t = THETA_MIN + i * step;
    grid[i] = t;

    // Gaussian prior log density (unnormalized)
    let logW = -(t * t) / (2 * PRIOR_SD * PRIOR_SD);

    for (const item of items) {
      const p = clamp(
        irtProbability(t, item.irtDifficulty, item.irtDiscrimination),
        1e-9,
        1 - 1e-9,
      );
      logW += item.isCorrect ? Math.log(p) : Math.log(1 - p);
    }

    logWeights[i] = logW;
    if (logW > maxLogW) {
      maxLogW = logW;
    }
  }

  let sumW = 0;
  let sumTheta = 0;
  for (let i = 0; i < QUADRATURE_POINTS; i++) {
    const w = Math.exp(logWeights[i] - maxLogW);
    sumW += w;
    sumTheta += w * grid[i];
  }

  const mean = sumTheta / sumW;

  let sumVar = 0;
  for (let i = 0; i < QUADRATURE_POINTS; i++) {
    const w = Math.exp(logWeights[i] - maxLogW);
    const diff = grid[i] - mean;
    sumVar += w * diff * diff;
  }

  const se = Math.sqrt(sumVar / sumW);

  return {
    theta: Number(mean.toFixed(3)),
    standardError: Number(se.toFixed(3)),
  };
}

export function thetaToScore(theta: number): number {
  // Maps theta in [-2.35, +2.35] smoothly to [12, 98]
  const normalized = (theta + 2.35) / 4.7;
  return Math.round(clamp(12 + normalized * 86, 8, 99));
}

export function thetaToGradeInfo(theta: number): {
  gradeEquivalent: string;
  gradeNumeric: number;
  tier: TierId;
} {
  if (theta < -1.35) {
    return {
      gradeEquivalent: "Grade 6–7",
      gradeNumeric: 6.5,
      tier: "middle_school",
    };
  }
  if (theta < -0.75) {
    return {
      gradeEquivalent: "Grade 7–8",
      gradeNumeric: 7.5,
      tier: "middle_school",
    };
  }
  if (theta < -0.25) {
    return {
      gradeEquivalent: "Grade 8",
      gradeNumeric: 8.2,
      tier: "middle_school",
    };
  }
  if (theta < 0.2) {
    return {
      gradeEquivalent: "Grade 9–10",
      gradeNumeric: 9.5,
      tier: "high_school",
    };
  }
  if (theta < 0.65) {
    return {
      gradeEquivalent: "Grade 10–11",
      gradeNumeric: 10.5,
      tier: "high_school",
    };
  }
  if (theta < 1.05) {
    return {
      gradeEquivalent: "Grade 11–12",
      gradeNumeric: 11.5,
      tier: "high_school",
    };
  }
  if (theta < 1.35) {
    return {
      gradeEquivalent: "Grade 12 / AP",
      gradeNumeric: 12.2,
      tier: "high_school",
    };
  }
  if (theta < 1.7) {
    return {
      gradeEquivalent: "College Yr 1",
      gradeNumeric: 13.2,
      tier: "college",
    };
  }
  if (theta < 2.05) {
    return {
      gradeEquivalent: "College Yr 2",
      gradeNumeric: 14.2,
      tier: "college",
    };
  }
  return {
    gradeEquivalent: "College Yr 3+",
    gradeNumeric: 15.2,
    tier: "college",
  };
}

export function createInitialAdaptiveState(mode: DiagnosticMode): AdaptiveState {
  const { startingDifficulty, sprintItemsPerDomain } = QUESTION_BANK.adaptiveConfig;
  const targetItemsPerDomain = mode === "sprint_12" ? sprintItemsPerDomain : 12;

  return {
    mode,
    targetItemsPerDomain,
    totalTargetItems: targetItemsPerDomain * DOMAIN_ORDER.length,
    answeredIds: [],
    perDomainTargetDifficulty: {
      quantitative_math: startingDifficulty,
      systems_and_cs: startingDifficulty,
      verbal_and_rhetoric: startingDifficulty,
      scientific_reasoning: startingDifficulty,
    },
    perDomainAnsweredCount: {
      quantitative_math: 0,
      systems_and_cs: 0,
      verbal_and_rhetoric: 0,
      scientific_reasoning: 0,
    },
    perDomainTheta: {
      quantitative_math: 0,
      systems_and_cs: 0,
      verbal_and_rhetoric: 0,
      scientific_reasoning: 0,
    },
  };
}

/**
 * Selects the next adaptive question using round-robin domain balancing
 * and closest-difficulty matching against each domain's adaptive target.
 */
export function selectNextQuestion(state: AdaptiveState): CalibratedQuestion | null {
  if (state.answeredIds.length >= state.totalTargetItems) {
    return null;
  }

  const answeredSet = new Set(state.answeredIds);

  // Pick the first domain with the fewest answered items so all 4 axes progress in lockstep
  let chosenDomain: DomainId | null = null;
  let minCount = Infinity;

  for (const domain of DOMAIN_ORDER) {
    const count = state.perDomainAnsweredCount[domain];
    if (count < state.targetItemsPerDomain && count < minCount) {
      minCount = count;
      chosenDomain = domain;
    }
  }

  if (!chosenDomain) {
    return null;
  }

  const candidates = QUESTIONS_BY_DOMAIN[chosenDomain].filter(
    (q) => !answeredSet.has(q.id),
  );
  if (candidates.length === 0) {
    return null;
  }

  const targetDiff = state.perDomainTargetDifficulty[chosenDomain];

  candidates.sort((a, b) => {
    const distA = Math.abs(a.irtDifficulty - targetDiff);
    const distB = Math.abs(b.irtDifficulty - targetDiff);
    if (Math.abs(distA - distB) > 1e-6) {
      return distA - distB;
    }
    // Tie-break by higher IRT discrimination (higher Fisher information)
    return b.irtDiscrimination - a.irtDiscrimination;
  });

  return candidates[0];
}

export function advanceAdaptiveState(
  state: AdaptiveState,
  question: CalibratedQuestion,
  isCorrect: boolean,
  domainHistory: Array<{
    irtDifficulty: number;
    irtDiscrimination: number;
    isCorrect: boolean;
  }>,
): AdaptiveState {
  const { stepUpOnCorrect, stepDownOnIncorrect } = QUESTION_BANK.adaptiveConfig;
  const domain = question.domain;

  const updatedHistory = [
    ...domainHistory,
    {
      irtDifficulty: question.irtDifficulty,
      irtDiscrimination: question.irtDiscrimination,
      isCorrect,
    },
  ];

  const { theta } = estimateDomainTheta(updatedHistory);
  const rawStepTarget =
    question.irtDifficulty + (isCorrect ? stepUpOnCorrect : -stepDownOnIncorrect);
  // Keep adaptive stepping faithful to the calibrated +/-0.85 config while bounded to the bank range
  const nextTarget = Number(clamp(rawStepTarget, -2.0, 2.4).toFixed(3));

  return {
    ...state,
    answeredIds: [...state.answeredIds, question.id],
    perDomainTargetDifficulty: {
      ...state.perDomainTargetDifficulty,
      [domain]: nextTarget,
    },
    perDomainAnsweredCount: {
      ...state.perDomainAnsweredCount,
      [domain]: state.perDomainAnsweredCount[domain] + 1,
    },
    perDomainTheta: {
      ...state.perDomainTheta,
      [domain]: theta,
    },
  };
}

function classifyArchetype(
  domainScores: Record<DomainId, DomainScore>,
  spikinessIndex: number,
  topDomain: DomainId,
  gapDomain: DomainId,
): SpikyArchetype {
  const scores = DOMAIN_ORDER.map((d) => domainScores[d].score);
  const minScore = Math.min(...scores);
  const maxScore = Math.max(...scores);
  const math = domainScores.quantitative_math.score;
  const cs = domainScores.systems_and_cs.score;
  const verbal = domainScores.verbal_and_rhetoric.score;
  const sci = domainScores.scientific_reasoning.score;

  if (minScore >= 76 && spikinessIndex < 3.0) {
    return {
      id: "the_polymath",
      title: "The Polymath",
      tagline: "College-grade synthesis across all four domains.",
      summary:
        "You cleared high-difficulty probes across every axis without a weak floor. Traditional single-grade pacing is your biggest bottleneck.",
    };
  }

  if (spikinessIndex < 2.2) {
    return {
      id: "balanced_builder",
      title: "The Balanced Builder",
      tagline: "Evenly matched across all four axes and ready for a breakout.",
      summary:
        "Your four domains move closely together. Pushing one peak domain higher will unlock fast cross-domain momentum across the other three.",
    };
  }

  if (math >= 72 && cs >= 72 && Math.min(verbal, sci) <= Math.min(math, cs) - 14) {
    return {
      id: "systems_architect",
      title: "The Systems Architect",
      tagline: "Formal math and systems instincts far ahead of standard grade bands.",
      summary: `Your ${DOMAIN_META[topDomain].label} and ${topDomain === "quantitative_math" ? "Systems & CS" : "Quantitative Math"} peaks can directly unlock ${DOMAIN_META[gapDomain].label} through invariants and logic.`,
    };
  }

  if (verbal >= 72 && sci >= 72 && Math.min(math, cs) <= Math.min(verbal, sci) - 14) {
    return {
      id: "sharp_investigator",
      title: "The Sharp Investigator",
      tagline: "Razor-sharp causal reasoning and argumentation ahead of formal notation.",
      summary: `You dissect claims and hidden assumptions effortlessly. Translating those mental models into formal notation will rapidly close your ${DOMAIN_META[gapDomain].label} gap.`,
    };
  }

  switch (topDomain) {
    case "systems_and_cs":
      return {
        id: "systems_hacker",
        title: "The Systems Hacker",
        tagline: `Builder instinct peaking at ${domainScores.systems_and_cs.gradeEquivalent} in Systems & CS.`,
        summary: `You reason naturally about architectures, state, and trade-offs. Routing ${DOMAIN_META[gapDomain].label} through code and systems analogies unlocks fast mastery.`,
      };
    case "quantitative_math":
      return {
        id: "quant_sprinter",
        title: "The Quant Sprinter",
        tagline: `Fast mathematical intuition peaking at ${domainScores.quantitative_math.gradeEquivalent}.`,
        summary: `You spot structural equations quickly. Using your quantitative rigor as a bridge into ${DOMAIN_META[gapDomain].label} will close your widest gap in a fraction of normal class time.`,
      };
    case "verbal_and_rhetoric":
      return {
        id: "sharp_rhetorician",
        title: "The Sharp Rhetorician",
        tagline: `High-precision logic & synthesis peaking at ${domainScores.verbal_and_rhetoric.gradeEquivalent}.`,
        summary: `You catch hidden assumptions and structural flaws effortlessly. Anchoring ${DOMAIN_META[gapDomain].label} in conceptual proofs before formulas will double your speed.`,
      };
    case "scientific_reasoning":
    default:
      return {
        id: "first_principles_thinker",
        title: "The First-Principles Thinker",
        tagline: `Strong empirical mental models peaking at ${domainScores.scientific_reasoning.gradeEquivalent}.`,
        summary: `You intuit conservation laws, base rates, and confounding variables instinctively (${maxScore}/100 peak). We can wire that intuition straight into ${DOMAIN_META[gapDomain].label}.`,
      };
  }
}

function buildTransferBridges(
  domainScores: Record<DomainId, DomainScore>,
  responses: EvaluatedResponse[],
  topDomain: DomainId,
  gapDomain: DomainId,
): TransferBridge[] {
  const bridges: TransferBridge[] = [];
  const usedQuestionIds = new Set<string>();

  // Priority 1: Missed items in gap domain or any domain
  const missed = responses
    .filter((r) => !r.isCorrect)
    .sort((a, b) => {
      const aIsGap = a.domain === gapDomain ? 0 : 1;
      const bIsGap = b.domain === gapDomain ? 0 : 1;
      if (aIsGap !== bIsGap) return aIsGap - bIsGap;
      return a.irtDifficulty - b.irtDifficulty;
    });

  for (const item of missed) {
    if (bridges.length >= 4) break;
    const fromDomain =
      item.domain === topDomain
        ? DOMAIN_ORDER.find((d) => d !== item.domain) || topDomain
        : topDomain;
    usedQuestionIds.add(item.questionId);
    bridges.push({
      id: `bridge-${item.questionId}`,
      fromDomain,
      fromLabel: DOMAIN_META[fromDomain].label,
      toDomain: item.domain,
      toLabel: DOMAIN_META[item.domain].label,
      targetSubSkill: item.subSkill,
      targetGrade: item.gradeEquivalent,
      transferHook: item.transferHook,
      whyItClicks: `Leverage your ${domainScores[fromDomain].gradeEquivalent} intuition in ${DOMAIN_META[fromDomain].shortLabel} to master ${item.subSkill} without rote review.`,
      lockedPreview: bridges.length >= 2,
    });
  }

  // Priority 2: Next frontier items slightly above the user's current theta in their gap domain(s)
  const sortedDomainsByNeed = [...DOMAIN_ORDER].sort(
    (a, b) => domainScores[a].score - domainScores[b].score,
  );

  for (const targetDomain of sortedDomainsByNeed) {
    if (bridges.length >= 4) break;
    const targetTheta = domainScores[targetDomain].theta;
    const frontier = QUESTIONS_BY_DOMAIN[targetDomain].find(
      (q) => !usedQuestionIds.has(q.id) && q.irtDifficulty >= targetTheta - 0.1,
    ) || QUESTIONS_BY_DOMAIN[targetDomain][QUESTIONS_BY_DOMAIN[targetDomain].length - 1];

    if (frontier && !usedQuestionIds.has(frontier.id)) {
      usedQuestionIds.add(frontier.id);
      const fromDomain =
        targetDomain === topDomain
          ? sortedDomainsByNeed[sortedDomainsByNeed.length - 1]
          : topDomain;
      bridges.push({
        id: `bridge-${frontier.id}`,
        fromDomain,
        fromLabel: DOMAIN_META[fromDomain].label,
        toDomain: targetDomain,
        toLabel: DOMAIN_META[targetDomain].label,
        targetSubSkill: frontier.subSkill,
        targetGrade: frontier.gradeEquivalent,
        transferHook: frontier.transferHook,
        whyItClicks: `Frontier unlock: connect ${DOMAIN_META[fromDomain].shortLabel} directly to ${frontier.subSkill} (${frontier.gradeEquivalent}).`,
        lockedPreview: bridges.length >= 2,
      });
    }
  }

  return bridges;
}

export function computeYearsAheadFlex(
  learnerStage: LearnerStage | null | undefined,
  domainScores: Record<DomainId, DomainScore>,
  topDomain: DomainId,
): YearsAheadFlex | null {
  if (!learnerStage || learnerStage === "self_taught") {
    return null;
  }

  const baselineMap: Record<
    Exclude<LearnerStage, "self_taught">,
    { baselineGrade: number; noun: string }
  > = {
    middle_school: { baselineGrade: 7.5, noun: "Middle Schooler" },
    high_school: { baselineGrade: 10.0, noun: "High Schooler" },
    college: { baselineGrade: 13.5, noun: "College" },
  };

  const config = baselineMap[learnerStage];
  const peak = domainScores[topDomain];
  const diff = Math.round(peak.gradeNumeric - config.baselineGrade);

  if (diff < 1) {
    return null;
  }

  const unit = diff === 1 ? "Yr" : "Yrs";
  return {
    stage: learnerStage,
    stageLabel: config.noun,
    yearsAhead: diff,
    domain: topDomain,
    headline: `${config.noun} · +${diff} ${unit} Ahead in ${peak.shortLabel}`,
  };
}

export function getGradeDeltaBadge(result: DiagnosticResult): string {
  if (result.yearsAheadFlex) {
    const unit = result.yearsAheadFlex.yearsAhead === 1 ? "Yr" : "Yrs";
    return `+${result.yearsAheadFlex.yearsAhead} ${unit} Ahead in ${DOMAIN_META[result.yearsAheadFlex.domain].shortLabel}`;
  }
  const peak = result.domainScores[result.topDomain];
  return `${peak.gradeEquivalent} Peak in ${peak.shortLabel}`;
}

export function evaluateDiagnosticSession(params: {
  slug: string;
  displayName?: string;
  mode: DiagnosticMode;
  learnerStage?: LearnerStage | null;
  challengedBySlug?: string | null;
  responses: SubmittedResponseInput[];
  durationSeconds?: number;
  createdAt?: string;
}): DiagnosticResult {
  const displayName =
    params.displayName?.trim().slice(0, 40) || "Anonymous Learner";

  const perDomainRunning: Record<
    DomainId,
    Array<{ irtDifficulty: number; irtDiscrimination: number; isCorrect: boolean }>
  > = {
    quantitative_math: [],
    systems_and_cs: [],
    verbal_and_rhetoric: [],
    scientific_reasoning: [],
  };

  const evaluated: EvaluatedResponse[] = [];
  const seenQuestions = new Set<string>();

  for (const input of params.responses) {
    const q = QUESTION_BY_ID[input.questionId];
    if (!q || seenQuestions.has(q.id)) {
      continue;
    }
    seenQuestions.add(q.id);

    const domainHist = perDomainRunning[q.domain];
    const thetaBefore = estimateDomainTheta(domainHist).theta;
    const isCorrect = input.selectedIndex === q.correctIndex;

    domainHist.push({
      irtDifficulty: q.irtDifficulty,
      irtDiscrimination: q.irtDiscrimination,
      isCorrect,
    });

    const thetaAfter = estimateDomainTheta(domainHist).theta;

    evaluated.push({
      stepIndex: evaluated.length,
      questionId: q.id,
      domain: q.domain,
      tier: q.tier,
      gradeEquivalent: q.gradeEquivalent,
      subSkill: q.subSkill,
      prompt: q.prompt,
      options: q.options,
      selectedIndex: input.selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      responseMs: Math.max(400, Math.min(300_000, Math.round(input.responseMs || 15000))),
      targetSeconds: q.targetSeconds,
      irtDifficulty: q.irtDifficulty,
      irtDiscrimination: q.irtDiscrimination,
      thetaBefore,
      thetaAfter,
      explanation: q.explanation,
      transferHook: q.transferHook,
    });
  }

  const domainScores = {} as Record<DomainId, DomainScore>;

  for (const domain of DOMAIN_ORDER) {
    const domainItems = evaluated.filter((r) => r.domain === domain);
    const { theta, standardError } = estimateDomainTheta(
      domainItems.map((r) => ({
        irtDifficulty: r.irtDifficulty,
        irtDiscrimination: r.irtDiscrimination,
        isCorrect: r.isCorrect,
      })),
    );

    const score = thetaToScore(theta);
    const { gradeEquivalent, gradeNumeric, tier } = thetaToGradeInfo(theta);
    const correctCount = domainItems.filter((r) => r.isCorrect).length;
    const answeredCount = domainItems.length;
    const accuracy = answeredCount > 0 ? correctCount / answeredCount : 0;
    const averageResponseMs =
      answeredCount > 0
        ? Math.round(
            domainItems.reduce((acc, r) => acc + r.responseMs, 0) / answeredCount,
          )
        : 0;
    const avgTargetMs =
      answeredCount > 0
        ? (domainItems.reduce((acc, r) => acc + r.targetSeconds, 0) /
            answeredCount) *
          1000
        : 20_000;

    let paceLabel: "Rapid" | "Balanced" | "Deliberate" = "Balanced";
    if (averageResponseMs > 0 && averageResponseMs < avgTargetMs * 0.72) {
      paceLabel = "Rapid";
    } else if (averageResponseMs > avgTargetMs * 1.25) {
      paceLabel = "Deliberate";
    }

    const correctSorted = domainItems
      .filter((r) => r.isCorrect)
      .sort((a, b) => b.irtDifficulty - a.irtDifficulty);
    const missedSorted = domainItems
      .filter((r) => !r.isCorrect)
      .sort((a, b) => a.irtDifficulty - b.irtDifficulty);

    const bankInDomain = QUESTIONS_BY_DOMAIN[domain];
    const nextUnseenFrontier =
      bankInDomain.find((q) => q.irtDifficulty > theta + 0.15) ||
      bankInDomain[bankInDomain.length - 1];

    domainScores[domain] = {
      domain,
      label: DOMAIN_META[domain].label,
      shortLabel: DOMAIN_META[domain].shortLabel,
      theta,
      standardError,
      score,
      gradeEquivalent,
      gradeNumeric,
      tier,
      answeredCount,
      correctCount,
      accuracy: Number(accuracy.toFixed(3)),
      averageResponseMs,
      paceLabel,
      peakSubSkill:
        correctSorted[0]?.subSkill || bankInDomain[0].subSkill,
      frontierSubSkill:
        missedSorted[0]?.subSkill || nextUnseenFrontier.subSkill,
    };
  }

  // Consistent tie-breaker order aligned with archetype priority so badge & title always match
  const TIE_BREAK_PRIORITY: Record<DomainId, number> = {
    systems_and_cs: 0,
    quantitative_math: 1,
    scientific_reasoning: 2,
    verbal_and_rhetoric: 3,
  };

  const orderedByScore = [...DOMAIN_ORDER].sort((a, b) => {
    if (domainScores[b].score !== domainScores[a].score) {
      return domainScores[b].score - domainScores[a].score;
    }
    if (Math.abs(domainScores[b].theta - domainScores[a].theta) > 0.02) {
      return domainScores[b].theta - domainScores[a].theta;
    }
    return TIE_BREAK_PRIORITY[a] - TIE_BREAK_PRIORITY[b];
  });
  const topDomain = orderedByScore[0];
  const gapDomain = orderedByScore[orderedByScore.length - 1];

  const scoreValues = DOMAIN_ORDER.map((d) => domainScores[d].score);
  const overallScore = Math.round(
    scoreValues.reduce((sum, v) => sum + v, 0) / scoreValues.length,
  );
  const mean = overallScore;
  const variance =
    scoreValues.reduce((sum, v) => sum + (v - mean) ** 2, 0) / scoreValues.length;
  const stdDev = Math.sqrt(variance);
  const spread = Math.max(...scoreValues) - Math.min(...scoreValues);

  // Spikiness Index 0.0 – 10.0
  const spikinessIndex = Number(
    clamp((spread / 55) * 6.2 + (stdDev / 24) * 3.8, 0.4, 10).toFixed(1),
  );

  const gradeNumerics = DOMAIN_ORDER.map((d) => domainScores[d].gradeNumeric);
  const gradeDiff = Math.max(...gradeNumerics) - Math.min(...gradeNumerics);
  const gradeSpreadLabel =
    gradeDiff >= 1
      ? `${gradeDiff.toFixed(1)} grade-levels wide`
      : "< 1 grade-level spread";

  const archetype = classifyArchetype(
    domainScores,
    spikinessIndex,
    topDomain,
    gapDomain,
  );

  const transferBridges = buildTransferBridges(
    domainScores,
    evaluated,
    topDomain,
    gapDomain,
  );

  const computedDurationSeconds =
    params.durationSeconds && params.durationSeconds > 0
      ? Math.round(params.durationSeconds)
      : Math.max(
          1,
          Math.round(
            evaluated.reduce((sum, r) => sum + r.responseMs, 0) / 1000,
          ),
        );

  const learnerStage = params.learnerStage || null;
  const yearsAheadFlex = computeYearsAheadFlex(
    learnerStage,
    domainScores,
    topDomain,
  );

  return {
    slug: params.slug,
    displayName,
    mode: params.mode,
    learnerStage,
    yearsAheadFlex,
    challengedBySlug: params.challengedBySlug || null,
    createdAt: params.createdAt || new Date().toISOString(),
    totalQuestions: evaluated.length,
    correctCount: evaluated.filter((r) => r.isCorrect).length,
    durationSeconds: computedDurationSeconds,
    overallScore,
    spikinessIndex,
    gradeSpreadLabel,
    topDomain,
    gapDomain,
    archetype,
    domainScores,
    transferBridges,
    responses: evaluated,
  };
}

export interface ProfileComparison {
  axisDeltas: Array<{
    domain: DomainId;
    label: string;
    shortLabel: string;
    scoreA: number;
    scoreB: number;
    delta: number; // scoreA - scoreB
    gradeA: string;
    gradeB: string;
    leader: "A" | "B" | "tie";
  }>;
  complementarityScore: number; // 0..100
  combinedCeilingScore: number; // average of max(A, B) across 4 axes
  aTeachesB: DomainId;
  bTeachesA: DomainId;
  headline: string;
}

export function compareProfiles(
  a: DiagnosticResult,
  b: DiagnosticResult,
): ProfileComparison {
  const axisDeltas = DOMAIN_ORDER.map((domain) => {
    const scoreA = a.domainScores[domain].score;
    const scoreB = b.domainScores[domain].score;
    const delta = scoreA - scoreB;
    const leader: "A" | "B" | "tie" =
      Math.abs(delta) <= 2 ? "tie" : delta > 0 ? "A" : "B";
    return {
      domain,
      label: DOMAIN_META[domain].label,
      shortLabel: DOMAIN_META[domain].shortLabel,
      scoreA,
      scoreB,
      delta,
      gradeA: a.domainScores[domain].gradeEquivalent,
      gradeB: b.domainScores[domain].gradeEquivalent,
      leader,
    };
  });

  const combinedCeilingScore = Math.round(
    axisDeltas.reduce((sum, d) => sum + Math.max(d.scoreA, d.scoreB), 0) /
      axisDeltas.length,
  );
  const maxIndividualOverall = Math.max(a.overallScore, b.overallScore);
  const lift = Math.max(0, combinedCeilingScore - maxIndividualOverall);
  const avgAbsDelta =
    axisDeltas.reduce((sum, d) => sum + Math.abs(d.delta), 0) / axisDeltas.length;

  const hasMutualLead =
    axisDeltas.some((d) => d.leader === "A") &&
    axisDeltas.some((d) => d.leader === "B");

  const complementarityScore = Math.round(
    clamp(
      (hasMutualLead ? 42 : 18) + lift * 2.4 + Math.min(avgAbsDelta, 30) * 1.1,
      15,
      99,
    ),
  );

  const sortedForA = [...axisDeltas].sort((x, y) => y.delta - x.delta);
  const sortedForB = [...axisDeltas].sort((x, y) => x.delta - y.delta);
  const aTeachesB = sortedForA[0].domain;
  const bTeachesA = sortedForB[0].domain;

  const headline = hasMutualLead
    ? `Complementary spikes: ${a.displayName} leads ${DOMAIN_META[aTeachesB].shortLabel} while ${b.displayName} leads ${DOMAIN_META[bTeachesA].shortLabel}.`
    : `Combined team ceiling hits ${combinedCeilingScore}/100 across all four mastery axes.`;

  return {
    axisDeltas,
    complementarityScore,
    combinedCeilingScore,
    aTeachesB,
    bTeachesA,
    headline,
  };
}

/**
 * Compact URL-safe snapshot payload so OG cards or shared links work even without DB round-trips.
 */
export interface CompactSnapshot {
  n: string; // displayName
  m: number; // math score
  c: number; // cs score
  v: number; // verbal score
  s: number; // science score
  k: number; // spikinessIndex
  a: string; // archetype title
  gm: string; // math grade
  gc: string; // cs grade
  gv: string; // verbal grade
  gs: string; // science grade
}

export function resultToCompactSnapshot(result: DiagnosticResult): CompactSnapshot {
  return {
    n: result.displayName,
    m: result.domainScores.quantitative_math.score,
    c: result.domainScores.systems_and_cs.score,
    v: result.domainScores.verbal_and_rhetoric.score,
    s: result.domainScores.scientific_reasoning.score,
    k: result.spikinessIndex,
    a: result.archetype.title,
    gm: result.domainScores.quantitative_math.gradeEquivalent,
    gc: result.domainScores.systems_and_cs.gradeEquivalent,
    gv: result.domainScores.verbal_and_rhetoric.gradeEquivalent,
    gs: result.domainScores.scientific_reasoning.gradeEquivalent,
  };
}

export function validateQuestionBankIntegrity(): {
  ok: boolean;
  totalQuestions: number;
  countsByDomain: Record<DomainId, number>;
  errors: string[];
} {
  const errors: string[] = [];
  const countsByDomain: Record<DomainId, number> = {
    quantitative_math: 0,
    systems_and_cs: 0,
    verbal_and_rhetoric: 0,
    scientific_reasoning: 0,
  };
  const seen = new Set<string>();

  for (const q of ALL_QUESTIONS) {
    if (seen.has(q.id)) errors.push(`Duplicate id: ${q.id}`);
    seen.add(q.id);
    countsByDomain[q.domain] += 1;
    if (q.options.length !== 4) errors.push(`${q.id}: must have 4 options`);
    if (q.correctIndex < 0 || q.correctIndex > 3) {
      errors.push(`${q.id}: invalid correctIndex`);
    }
    if (!q.transferHook || !q.explanation) {
      errors.push(`${q.id}: missing explanation or transferHook`);
    }
  }

  for (const d of DOMAIN_ORDER) {
    if (countsByDomain[d] !== 12) {
      errors.push(`Domain ${d} has ${countsByDomain[d]} questions, expected 12`);
    }
  }

  return {
    ok: errors.length === 0 && ALL_QUESTIONS.length === 48,
    totalQuestions: ALL_QUESTIONS.length,
    countsByDomain,
    errors,
  };
}
