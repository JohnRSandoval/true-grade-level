import type { LessonProgress, LessonStep } from "./pilot-types";

const CHECK_DELAY_MS = 24 * 60 * 60 * 1000;

const CHECKS: Record<LessonStep, { prompt: string; answer: number; explanation: string }> = {
  starting: {
    prompt: "A position sensor reads 27 at step 2 and 48 at step 5. It changes by the same amount every step. What was its reading at step 0?",
    answer: 13,
    explanation: "The reading rises by 21 over 3 steps, or 7 per step. Go back 2 steps from 27: 27 − 2 × 7 = 13.",
  },
  practice: {
    prompt: "In a file of fixed-size records, record 2 starts at byte 52 and record 5 starts at byte 88. What byte starts record 0?",
    answer: 28,
    explanation: "The stride is (88 − 52) ÷ (5 − 2) = 12 bytes per record. Subtract two strides from byte 52: 52 − 24 = 28.",
  },
  followUp: {
    prompt: "A tank fills at a constant rate. It holds 44 liters after 3 minutes and 68 liters after 7 minutes. How many liters were in the tank at minute 0?",
    answer: 26,
    explanation: "The tank gains (68 − 44) ÷ (7 − 3) = 6 liters per minute. Subtract the first 3 minutes of filling: 44 − 18 = 26.",
  },
};

export function lessonView(progress: LessonProgress, now: Date) {
  let step: LessonStep | null = null;
  if (!progress.starting) step = "starting";
  else if (!progress.practice) step = "practice";
  else if (!progress.followUp && progress.dueAt && now >= new Date(progress.dueAt)) step = "followUp";

  return {
    step,
    prompt: step ? CHECKS[step].prompt : null,
    dueAt: progress.dueAt ?? null,
    starting: progress.starting ? { ...progress.starting, explanation: CHECKS.starting.explanation } : null,
    practice: progress.practice ? { ...progress.practice, explanation: CHECKS.practice.explanation } : null,
    followUp: progress.followUp ? { ...progress.followUp, explanation: CHECKS.followUp.explanation } : null,
  };
}

export function recordLessonAnswer(
  progress: LessonProgress,
  step: LessonStep,
  value: number,
  now: Date,
): LessonProgress | null {
  if (!Number.isSafeInteger(value) || lessonView(progress, now).step !== step) return null;
  return {
    ...progress,
    [step]: { value, correct: value === CHECKS[step].answer, at: now.toISOString() },
    ...(step === "practice" ? { dueAt: new Date(now.getTime() + CHECK_DELAY_MS).toISOString() } : {}),
  };
}
