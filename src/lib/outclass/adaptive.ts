import { gradeToPriorTheta, MAX_OUTCLASS_GRADE } from "./grades";
import { summarizeProbes } from "./diagnostic-mastery";
import { subjectIds } from "./generation/schemas";
import type { OutclassDiagnosticDuration, OutclassSkillTier, OutclassSubjectId } from "./types";

export const DIAGNOSTIC_LEASE_MS = 25_000;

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
  // Optional so already-completed diagnostics can be reopened.
  grade_range?: [number, number];
  sampled_skills?: number;
  sampled_strands?: number;
  available_strands?: number;
  confidence?: "preliminary" | "developing" | "supported";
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

type CurriculumPosition = { prerequisiteIds?: readonly string[]; strandId?: string };
export type Evidence = DiagnosticResponse & CurriculumPosition & { correct: boolean | null; prompt?: string };
export type AdaptiveItem = CurriculumPosition & {
  quality?: number;
  preference?: number;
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
  onlySubject?: OutclassSubjectId,
): SubjectRecord<number> {
  // Preserve the budget of existing mixed sessions even with a one-subject catalog.
  if (onlySubject) return mapSubjects(id => id === onlySubject && assessed.includes(id)
    ? ({ 10: 15, 15: 22, 30: 42, 60: 78 } as const)[duration] : 0);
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

// The authored grade is a curriculum coordinate. Bank IRT difficulties overlap
// across grades, so converting their raw value to a grade biases placement.
// Integrate over a broad prior with a four-choice guessing floor and a slip
// allowance. The weights are design defaults, pending empirical calibration.
const guessing = 0.25;
export function gradeSuccessChance(itemGrade: number, level: number) {
  return guessing + 0.69 / (1 + Math.exp((itemGrade - level - 0.4) / 0.85));
}

export function gradePosterior(prior: number, answered: readonly Evidence[]) {
  const start = gradeFromTheta(prior);
  const counts = new Map<string, number>();
  for (const { skill_node_id: id } of answered) counts.set(id, (counts.get(id) ?? 0) + 1);
  const probes = answered.map(response => ({
    grade: response.itemGrade ?? gradeFromTheta(response.difficulty),
    correct: response.correct,
    // Several similar probes narrow the range less than independent skills.
    weight: 1 / Math.sqrt(counts.get(response.skill_node_id)!),
  }));
  function likelihood(probe: typeof probes[number], level: number) {
    const chance = gradeSuccessChance(probe.grade, level);
    return probe.correct ? chance : 1 - chance;
  }
  // Extend beyond K and college so truncation does not pull endpoint estimates
  // toward the middle. Clamp only the reported values.
  let priorMass = 0;
  const grid = Array.from({ length: 145 }, (_, i) => {
    const level = (i - 36) / 4;
    // A Student t prior (four degrees of freedom, one theta unit of
    // scale) lets sustained evidence outweigh even a distant starting grade.
    let mass = (1 + ((level - start) / 3.6) ** 2 / 4) ** -2.5;
    priorMass += mass;
    for (const probe of probes) mass *= likelihood(probe, level) ** probe.weight;
    return { level, mass };
  });
  const total = grid.reduce((sum, p) => sum + p.mass, 0);
  const mean = grid.reduce((sum, p) => sum + p.mass * p.level, 0) / total;
  const variance = grid.reduce((sum, p) => sum + p.mass * (p.level - mean) ** 2, 0) / total;
  function quantile(fraction: number) {
    let remaining = total * fraction;
    for (const { level, mass } of grid) {
      remaining -= mass;
      if (remaining <= 0) return Math.min(MAX_OUTCLASS_GRADE, Math.max(0, level));
    }
    return MAX_OUTCLASS_GRADE;
  }

  // Compare the whole distribution with guessing, rather than giving a
  // short check credit for the best-fitting grade after seeing the answers.
  const byChance = probes.reduce((mass, probe) => mass * (probe.correct ? guessing : 1 - guessing) ** probe.weight, 1);
  return { grid, total, quantile, probes, variance, likelihood, predictiveRatio: total / priorMass / byChance };
}

function placement(prior: number, answered: readonly Evidence[]) {
  const { quantile, probes, variance, likelihood, predictiveRatio } = gradePosterior(prior, answered);
  // Avoid extrapolating entire untested years from one lucky pick or slip.
  const floor = Math.max(0, Math.min(...probes.map(p => p.grade)) - 1);
  const ceiling = Math.min(MAX_OUTCLASS_GRADE, Math.max(floor, ...probes.filter(p => p.correct).map(p => p.grade + 0.5)));
  const grade = Math.max(floor, Math.min(ceiling, quantile(0.5)));
  const grade_range: [number, number] = [Math.min(grade, quantile(0.1)), Math.max(grade, quantile(0.9))];
  // At the curriculum edges even a string of guesses can yield a very
  // narrow clamped range. Check how well the *reported* grade explains the
  // answers compared with guessing, discounting repeats just as above.
  const evidenceRatio = probes.reduce((ratio, probe) => {
    const baseline = probe.correct ? guessing : 1 - guessing;
    return ratio * (likelihood(probe, grade) / baseline) ** probe.weight;
  }, 1);
  return {
    estimate: { grade_equivalent: grade, grade_range, theta: gradeToPriorTheta(grade), standard_error: Math.sqrt(variance) / 3.6 },
    evidenceRatio, predictiveRatio,
  };
}

export function subjectEstimates(priors: SubjectRecord<number>, history: readonly Evidence[]): SubjectRecord<SubjectEstimate> {
  return mapSubjects(subject => estimateSubject(priors[subject], history.filter(response => response.subject === subject)));
}

export function estimateSubject(prior: number, observed: readonly Evidence[], policy: "diagnostic" | "sprint" = "diagnostic"): SubjectEstimate {
  const answered = observed.filter(response => response.correct !== null);
  const sampled = new Set(answered.map(response => response.skill_node_id)).size;
  const strands = new Set(answered.flatMap(response => response.strandId ? [response.strandId] : [])).size;
  const correct = answered.filter(response => response.correct).length;
  const { estimate, evidenceRatio, predictiveRatio } = answered.length
    ? placement(prior, answered) : { estimate: null, evidenceRatio: 0, predictiveRatio: 0 };
  const range = estimate?.grade_range;
  // These are conservative reporting thresholds, not calibrated odds of
  // mastery. A single lucky answer cannot reach 4x the guessing baseline.
  const developing = answered.length >= 3 && sampled >= 2 && evidenceRatio >= 4
    && (policy !== "sprint" || predictiveRatio >= 3);
  const supported = range && range[1] - range[0] <= 4.5 && answered.length >= 6 && sampled >= 4
    && strands >= 2 && correct < answered.length && evidenceRatio >= 10
    && (policy !== "sprint" || predictiveRatio >= 20);
  return {
    ...(estimate ?? { theta: prior, standard_error: Math.SQRT2, grade_equivalent: null }),
    observed_count: observed.length,
    answered_count: answered.length,
    correct_count: correct,
    sampled_skills: sampled,
    sampled_strands: strands,
    confidence: supported ? "supported" : developing ? "developing" : "preliminary",
  };
}

export function nextDiagnosticSubject(
  budget: SubjectRecord<number>, history: readonly DiagnosticResponse[],
): OutclassSubjectId | undefined {
  const counts = mapSubjects(subject => history.filter(response => response.subject === subject).length);
  return subjectIds.filter(subject => counts[subject] < budget[subject])
    .sort((left, right) => counts[left] - counts[right] || budget[right] - budget[left])[0];
}

type CalibrationEvidence = DiagnosticResponse & CurriculumPosition & { correct?: boolean | null };

// Difficulty calibrations overlap between school tiers. Bound the curriculum first, then rank items inside it.
export function gradeWindow(theta: number, startingGrade: number | null, history: readonly CalibrationEvidence[]) {
  const scored = history.filter(response => typeof response.correct === "boolean");
  const last = scored.at(-1);
  const placement = startingGrade ?? Math.round(gradeFromTheta(theta));
  if (!last) return { min: Math.max(0, placement - 2), max: Math.min(18, placement + 2), aim: placement, maxTier: 3 };
  const legacyBand = { elementary: [0, 5], middle_school: [6, 8], high_school: [9, 12], college: [13, 18] }[last.tier];
  const previous = last.itemGrade ?? Math.min(legacyBand[1], Math.max(legacyBand[0], placement));
  const consecutive = scored.length > 1 && last.correct === scored.at(-2)?.correct;
  const step = (last.correct ? 1 : -1) * (consecutive ? 2 : 1);
  const otherSide = scored.flatMap(response => {
    if (response.correct === last.correct || response.itemGrade === undefined) return [];
    const distance = (response.itemGrade - previous) * Math.sign(step);
    return distance > 0 ? [distance] : [];
  });
  const distance = Math.min(Math.abs(step), Math.min(...otherSide) / 2);
  const aim = Math.max(0, Math.min(18, previous + Math.sign(step) * distance));
  return { min: Math.max(0, previous - (last.correct ? 1 : 3)),
    max: Math.min(18, previous + (last.correct ? 2 : 0)), aim,
    maxTier: Math.min(3, tierOrder.indexOf(last.tier) + (last.correct ? 1 : 0)) };
}

export function withinWindow(grade: number, tier: OutclassSkillTier, window: ReturnType<typeof gradeWindow>) {
  return grade >= window.min && grade <= window.max && tierOrder.indexOf(tier) <= window.maxTier;
}

const foundationDepth = 4;

function hasConfirmedSkill(totals: ReturnType<typeof summarizeProbes>) {
  return [...totals.values()].some(s => !s.wrong && (s.right >= 2 || s.successorPassed));
}

type ProbeWindow = ReturnType<typeof gradeWindow> & {
  focus?: { localMin: number; localMax: number; anchor: number };
};

// Longer checks in one subject can run out of nearby skills. Sample another
// strand before repeating one, but only after establishing a reliable foothold.
export function subjectProbeWindow(theta: number, grade: number | null, history: readonly CalibrationEvidence[]): ProbeWindow {
  const local = gradeWindow(theta, grade, history);
  const scored = history.filter(response => typeof response.correct === "boolean");
  if (scored.length < 4 || !scored.at(-1)?.correct || !scored.at(-2)?.correct) return local;
  if (!hasConfirmedSkill(summarizeProbes(scored))) return local;

  // Remember the level reached in this run of successes. A correct answer
  // on a lower foundation shouldn't send the next several questions down.
  const streak = scored.slice(scored.findLastIndex(response => !response.correct) + 1);
  const peak = Math.max(...streak.map(response => response.itemGrade ?? 0));
  const last = scored.at(-1)?.itemGrade;
  if (last === undefined) return local;
  const anchor = Math.min(peak, Math.floor(gradeFromTheta(theta)), last + foundationDepth);
  if (anchor <= 0) return local;
  return {
    ...local, aim: Math.max(local.aim, anchor), max: Math.max(local.max, anchor),
    min: Math.min(local.min, Math.max(0, Math.max(last, anchor) - foundationDepth)),
    focus: { localMin: local.min, localMax: local.max, anchor },
  };
}

export function selectAdaptiveItem<T extends AdaptiveItem>(
  items: readonly T[], theta: number, grade: number | null, history: readonly CalibrationEvidence[],
  duration: OutclassDiagnosticDuration, focusedWindow?: ProbeWindow,
): T | undefined {
  const seen = new Set(history.map(response => response.item_id));
  const bySkill = new Map(items.map(item => [item.skillNodeId, item]));
  const calibrated = history.map(response => {
    const node = bySkill.get(response.skill_node_id);
    return { ...response, itemGrade: response.itemGrade ?? node?.grade, strandId: response.strandId ?? node?.strandId,
      prerequisiteIds: response.prerequisiteIds ?? node?.prerequisiteIds };
  });
  const window = focusedWindow ?? gradeWindow(theta, grade, calibrated);
  const scored = calibrated.filter(response => typeof response.correct === "boolean");
  const last = scored.at(-1);
  const previous = scored.at(-2);
  const totals = summarizeProbes(scored);
  const sampledStrands = new Set(scored.map(response => response.strandId));
  const hasAnchor = hasConfirmedSkill(totals);
  const reversal = last && previous && last.correct !== previous.correct;
  // A short check needs a usable lesson anchor. On longer checks, reserve
  // regular probes for independent strands instead of following a single chain.
  const seekAnchor = !hasAnchor && scored.length >= 2 && (duration === 10 || reversal || scored.length >= 3);
  const candidates = items.filter(item => !seen.has(item.id) && (item.quality ?? 1) >= 0.5
    && withinWindow(item.grade, item.tier, window));
  // In one subject, check an available prerequisite after a miss before
  // giving another strand its periodic exploration bonus.
  const traceMiss = focusedWindow && last?.correct === false && candidates.some(item =>
    !totals.has(item.skillNodeId) && last.prerequisiteIds?.includes(item.skillNodeId));
  const explore = !seekAnchor && !traceMiss && scored.length >= 2 && (scored.length + 1) % 3 === 0;
  const passed = last?.correct ? last : previous?.correct ? previous : undefined;
  const missed = last?.correct === false ? last : previous?.correct === false ? previous : undefined;

  function utility(item: T) {
    const skill = totals.get(item.skillNodeId);
    const newStrand = item.strandId && !sampledStrands.has(item.strandId);
    const distance = Math.abs(item.grade - window.aim);
    let value = -distance + 2 * itemInformation(theta, item.difficulty) + (item.quality ?? 1) + (item.preference ?? 0);
    if (newStrand) value += explore ? 5 : 0.35;
    if (skill) value -= skill.right + skill.wrong >= 2 ? 8 : 2;

    // Locate the failed dependency (including a second untested parent at
    // a join). A success is a reason to try its child, never to credit it.
    if (!skill && missed?.prerequisiteIds?.includes(item.skillNodeId) && (!last?.correct || reversal)) value += 6;
    if (!skill && last?.correct && item.prerequisiteIds?.includes(last.skill_node_id)) value += 3;
    if (skill && skill.right + skill.wrong === 1) {
      // Verify the boundary with a different application of the same idea.
      if (seekAnchor && item.skillNodeId === passed?.skill_node_id && skill.right) value += 9;
      else if (reversal && item.skillNodeId === missed?.skill_node_id && skill.wrong) value += 6;
      else if (last?.skill_node_id === item.skillNodeId && !last.correct && !last.prerequisiteIds?.length) value += 2;
    }
    return value;
  }

  const ranked = candidates.map(item => ({ item, value: utility(item) }))
    .sort((a, b) => b.value - a.value || a.item.id.localeCompare(b.item.id));
  const focus = focusedWindow?.focus;
  if (!focus) return ranked[0]?.item;
  const blocked = (item: T) => item.prerequisiteIds?.some(id => totals.get(id)?.wrong);
  const best = ranked.find(({ item }) => item.grade >= focus.localMin && item.grade <= focus.localMax)?.item;

  // Resume after a wider probe or a gradual drift to easier questions.
  // Don't force a third test of a skill just to get back to that level.
  const lastGrade = last?.itemGrade;
  if (lastGrade !== undefined && lastGrade < focus.anchor - 1
    && ((previous?.itemGrade ?? 0) - lastGrade > 1 || lastGrade < focus.anchor - foundationDepth + 1)) {
    const resume = ranked.find(({ item }) => {
      const skill = totals.get(item.skillNodeId);
      return item.grade >= focus.anchor - 1 && !blocked(item) && (!skill || skill.right + skill.wrong < 2);
    });
    if (resume) return resume.item;
  }

  // Preserve a direct successor or the first two checks of a strand.
  if (best && !totals.has(best.skillNodeId)) {
    const linked = last && best.prerequisiteIds?.includes(last.skill_node_id);
    if (linked || !best.strandId || scored.filter(r => r.strandId === best.strandId).length < 2) return best;
  }
  const fresh = ranked.find(({ item }) => item.strandId && !sampledStrands.has(item.strandId)
    && !history.some(entry => entry.skill_node_id === item.skillNodeId)
    && !blocked(item));
  return fresh?.item ?? best;
}

export function diagnosticTierRising(previous: OutclassSkillTier | undefined, next: OutclassSkillTier): boolean {
  return previous !== undefined && tierOrder.indexOf(next) > tierOrder.indexOf(previous);
}

export function diagnosticClockRunning(clock: DiagnosticClock, nowMs: number): boolean {
  return clock.activeSinceMs !== null && nowMs - clock.activeSinceMs < DIAGNOSTIC_LEASE_MS;
}

// Count only time covered by a live heartbeat. A disconnected tab stops
// accumulating time, but an active learner can exceed any preset estimate.
export function elapsedDiagnosticTime(clock: DiagnosticClock, nowMs: number): number {
  const elapsedSince = clock.activeSinceMs === null ? 0 : Math.max(0, nowMs - clock.activeSinceMs);
  return clock.elapsedMs + Math.min(elapsedSince, DIAGNOSTIC_LEASE_MS);
}

export function settleDiagnosticClock(
  clock: DiagnosticClock, nowMs: number, keepRunning: boolean,
): DiagnosticClock {
  return { elapsedMs: elapsedDiagnosticTime(clock, nowMs), activeSinceMs: keepRunning ? nowMs : null };
}

export function shouldTakeDiagnosticBreak(duration: OutclassDiagnosticDuration, count: number, previous: number): boolean {
  return duration === 60 && count > previous && count > 0 && count < 96 && count % 24 === 0;
}
