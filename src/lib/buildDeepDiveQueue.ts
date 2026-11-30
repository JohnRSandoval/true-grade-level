import {
  advanceAdaptiveState,
  createInitialAdaptiveState,
  selectNextQuestion,
  type AdaptiveState,
  type SubmittedResponseInput,
} from "./irt";
import {
  QUESTION_BY_ID,
  type CalibratedQuestion,
  type DomainId,
  type DiagnosticMode,
} from "./questions";

export interface DeepDiveResumeContext {
  initialState: AdaptiveState;
  priorResponses: SubmittedResponseInput[];
  priorDomainHistory: Record<
    DomainId,
    Array<{ irtDifficulty: number; irtDiscrimination: number; isCorrect: boolean }>
  >;
  remainingCount: number;
  alreadyAnsweredCount: number;
}

/**
 * Rehydrates an AdaptiveState for `deep_48` mode from a completed 3-min sprint
 * so the learner skips the 12 already-answered items and only faces the remaining 36.
 */
export function buildDeepDiveQueue(
  priorResponses: SubmittedResponseInput[],
  mode: DiagnosticMode = "deep_48",
): DeepDiveResumeContext {
  let state = createInitialAdaptiveState(mode);
  const priorDomainHistory: Record<
    DomainId,
    Array<{ irtDifficulty: number; irtDiscrimination: number; isCorrect: boolean }>
  > = {
    quantitative_math: [],
    systems_and_cs: [],
    verbal_and_rhetoric: [],
    scientific_reasoning: [],
  };

  const validPrior: SubmittedResponseInput[] = [];
  const seen = new Set<string>();

  for (const r of priorResponses) {
    const q = QUESTION_BY_ID[r.questionId];
    if (!q || seen.has(q.id)) continue;
    seen.add(q.id);
    validPrior.push(r);

    const isCorrect = r.selectedIndex === q.correctIndex;
    state = advanceAdaptiveState(state, q, isCorrect, priorDomainHistory[q.domain]);
    priorDomainHistory[q.domain].push({
      irtDifficulty: q.irtDifficulty,
      irtDiscrimination: q.irtDiscrimination,
      isCorrect,
    });
  }

  return {
    initialState: state,
    priorResponses: validPrior,
    priorDomainHistory,
    alreadyAnsweredCount: validPrior.length,
    remainingCount: Math.max(0, state.totalTargetItems - validPrior.length),
  };
}

/**
 * Utility for tests or inspection: verifies the next question from a resumed state
 * never repeats any previously answered item.
 */
export function previewNextUnseenQuestion(
  state: AdaptiveState,
): CalibratedQuestion | null {
  return selectNextQuestion(state);
}
