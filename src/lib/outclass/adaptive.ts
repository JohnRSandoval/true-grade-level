import { gradeToPriorTheta, MAX_OUTCLASS_GRADE } from "./grades";
import { subjectIds } from "./generation/schemas";
import type { OutclassDiagnosticDuration, OutclassSkillTier, OutclassSubjectId } from "./types";

export const DIAGNOSTIC_LEASE_MS = 25_000;
export const DIAGNOSTIC_BREAK_MS = 60_000;

const minimumTheta = -3;
const maximumTheta = 3;
const tierOrder: OutclassSkillTier[] = ["elementary", "middle_school", "high_school", "college"];
const itemsPerSubject = { 10: 3, 15: 5, 30: 9, 60: 16 } as const;

export type SubjectRecord<T> = Record<OutclassSubjectId, T>;
export type SubjectEstimate = {
  theta: number;
  standard_error: number;
  grade_equivalent: number | null;
  observed_count: number;
  answered_count: number;
  correct_count: number;
};

export type DiagnosticResponse = {
  item_id: string;
  skill_node_id: string;
  subject: OutclassSubjectId;
  difficulty: number;
  tier: OutclassSkillTier;
  itemGrade?: number;
  choice: number | null;
};

export type Evidence = DiagnosticResponse & { correct: boolean | null; prompt?: string };
export type AdaptiveItem = {
  id: string;
  skillNodeId: string;
  grade: number;
  tier: OutclassSkillTier;
  difficulty: number;
};

export type DiagnosticClock = {
  elapsedMs: number;
  activeSinceMs: number | null;
};

export function mapSubjects<T>(map: (subject: OutclassSubjectId) => T): SubjectRecord<T> {
  return Object.fromEntries(subjectIds.map(subject => [subject, map(subject)])) as SubjectRecord<T>;
}

export function diagnosticBudgets(
  duration: OutclassDiagnosticDuration, focus: readonly OutclassSubjectId[], assessed: readonly OutclassSubjectId[] = subjectIds,
): SubjectRecord<number> {
  const priorities = new Set(focus);
  const active = new Set(assessed);
  return mapSubjects(subject => active.has(subject)
    ? itemsPerSubject[duration] + (duration === 15 && priorities.has(subject) ? 2 : 0)
    : 0);
}

export function initialDiagnosticTheta(grade: number | null, imported: Partial<SubjectRecord<number | null>>): SubjectRecord<number> {
  return mapSubjects(subject => {
    const score = imported[subject];
    const hasImport = typeof score === "number" && Number.isFinite(score);
    const importTheta = hasImport ? (Math.min(100, Math.max(0, score)) - 50) / 20 : 0;
    if (grade === null) return importTheta * 0.65;
    const prior = gradeToPriorTheta(grade);
    return hasImport ? prior * 0.85 + importTheta * 0.15 : prior;
  });
}

export function itemSuccessProbability(theta: number, difficulty: number): number {
  return 1 / (1 + Math.exp(difficulty - theta));
}

export function itemInformation(theta: number, difficulty: number): number {
  const probability = itemSuccessProbability(theta, difficulty);
  return probability * (1 - probability);
}

export function updateDiagnosticTheta(theta: number, difficulty: number, correct: boolean | null, answered: number): number {
  if (correct === null) return theta;
  const step = answered === 0 ? 1.35 : answered === 1 ? 1.75 : Math.max(0.4, 1.05 / Math.sqrt((answered + 1) / 3));
  const observed = Number(correct);
  return Math.min(maximumTheta, Math.max(minimumTheta, theta + step * (observed - itemSuccessProbability(theta, difficulty))));
}

function gradeFromTheta(theta: number): number {
  const grade = Math.round((theta * 3.6 + 9) * 10) / 10;
  return Math.min(MAX_OUTCLASS_GRADE, Math.max(0, grade));
}

export function subjectEstimates(priors: SubjectRecord<number>, history: readonly Evidence[]): SubjectRecord<SubjectEstimate> {
  return mapSubjects(subject => {
    let theta = priors[subject];
    let information = 0.8;
    let observed = 0;
    let answered = 0;
    let correctCount = 0;

    for (const response of history) {
      if (response.subject !== subject) continue;
      observed++;
      if (response.correct === null) continue;
      information += itemInformation(theta, response.difficulty);
      theta = updateDiagnosticTheta(theta, response.difficulty, response.correct, answered);
      answered++;
      if (response.correct) correctCount++;
    }

    return {
      theta,
      standard_error: 1 / Math.sqrt(information),
      grade_equivalent: answered ? gradeFromTheta(theta) : null,
      observed_count: observed,
      answered_count: answered,
      correct_count: correctCount,
    };
  });
}

export function nextDiagnosticSubject(
  budget: SubjectRecord<number>, history: readonly DiagnosticResponse[],
): OutclassSubjectId | undefined {
  const counts = mapSubjects(subject => history.filter(response => response.subject === subject).length);
  return subjectIds.filter(subject => counts[subject] < budget[subject])
    .sort((left, right) => counts[left] - counts[right] || budget[right] - budget[left])[0];
}

type CalibrationEvidence = DiagnosticResponse & { correct?: boolean | null };

// Difficulty calibrations overlap between school tiers. Bound the curriculum first, then rank items inside it.
export function gradeWindow(theta: number, startingGrade: number | null, history: readonly CalibrationEvidence[]) {
  const scored = history.filter(response => typeof response.correct === "boolean");
  const last = scored.at(-1);
  const placement = startingGrade ?? Math.round(gradeFromTheta(theta));
  if (!last) return { min: Math.max(0, placement - 2), max: Math.min(18, placement + 2), aim: placement, maxTier: 3 };
  const legacyBand = { elementary: [0, 5], middle_school: [6, 8], high_school: [9, 12], college: [13, 18] }[last.tier];
  const previous = last.itemGrade ?? Math.min(legacyBand[1], Math.max(legacyBand[0], placement));
  const consecutive = scored.length > 1 && last.correct === scored.at(-2)?.correct;
  const aim = Math.max(0, Math.min(18, previous + (last.correct ? 1 : -1) * (consecutive ? 2 : 1)));
  return { min: Math.max(0, previous - (last.correct ? 1 : 3)),
    max: Math.min(18, previous + (last.correct ? 2 : 0)), aim,
    maxTier: Math.min(3, tierOrder.indexOf(last.tier) + (last.correct ? 1 : 0)) };
}

export function withinWindow(grade: number, tier: OutclassSkillTier, window: ReturnType<typeof gradeWindow>) {
  return grade >= window.min && grade <= window.max && tierOrder.indexOf(tier) <= window.maxTier;
}

export function selectAdaptiveItem<T extends AdaptiveItem>(
  items: readonly T[], theta: number, grade: number | null, history: readonly CalibrationEvidence[],
  _duration: OutclassDiagnosticDuration,
): T | undefined {
  const seenItems = new Set(history.map(response => response.item_id));
  const seenSkills = new Set(history.map(response => response.skill_node_id));
  const window = gradeWindow(theta, grade, history.map(response => ({ ...response,
    itemGrade: response.itemGrade ?? items.find(item => item.id === response.item_id)?.grade })));
  const candidates = items.filter(item => !seenItems.has(item.id) && withinWindow(item.grade, item.tier, window));
  function utility(item: T) {
    return itemInformation(theta, item.difficulty) * (seenSkills.has(item.skillNodeId) ? 0.94 : 1)
      / (1 + 0.18 * Math.abs(item.grade - window.aim));
  }
  return candidates.sort((a, b) => utility(b) - utility(a) || a.id.localeCompare(b.id))[0];
}

export function diagnosticTierRising(previous: OutclassSkillTier | undefined, next: OutclassSkillTier): boolean {
  return previous !== undefined && tierOrder.indexOf(next) > tierOrder.indexOf(previous);
}

export function diagnosticClockRunning(clock: DiagnosticClock, nowMs: number): boolean {
  return clock.activeSinceMs !== null && nowMs - clock.activeSinceMs < DIAGNOSTIC_LEASE_MS;
}

export function elapsedDiagnosticTime(clock: DiagnosticClock, nowMs: number, limitMs: number): number {
  const elapsedSince = clock.activeSinceMs === null ? 0 : Math.max(0, nowMs - clock.activeSinceMs);
  return Math.min(limitMs, clock.elapsedMs + Math.min(elapsedSince, DIAGNOSTIC_LEASE_MS));
}

export function settleDiagnosticClock(
  clock: DiagnosticClock, nowMs: number, limitMs: number, keepRunning: boolean,
): DiagnosticClock {
  const elapsedMs = elapsedDiagnosticTime(clock, nowMs, limitMs);
  return { elapsedMs, activeSinceMs: keepRunning && elapsedMs < limitMs ? nowMs : null };
}

export function shouldTakeDiagnosticBreak(duration: OutclassDiagnosticDuration, count: number, previous: number): boolean {
  return duration === 60 && count > previous && count > 0 && count < 96 && count % 24 === 0;
}
