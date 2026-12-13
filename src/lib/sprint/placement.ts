import {
  estimateSubject, gradePosterior, gradeSuccessChance,
  type AdaptiveItem, type Evidence, type SubjectEstimate,
} from "@/lib/outclass/adaptive";
import { gradeToPriorTheta, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";

// A chosen starting point is not evidence of mastery. In particular, the
// ordinary bounded estimate for all misses is just the lowest item minus one.
export function estimateSprintSubject(startingGrade: number, history: readonly Evidence[]): SubjectEstimate {
  const estimate = estimateSubject(gradeToPriorTheta(startingGrade), history, "sprint");
  if (estimate.answered_count < 2 || !estimate.correct_count) {
    return { ...estimate, grade_equivalent: null, grade_range: undefined, confidence: "preliminary" };
  }
  return estimate;
}

// Expected reduction in variance of the bounded grade, averaged over a
// correct and an incorrect next response. Reuse the scorer's guessing and
// slip model. A question everyone is likely to get right teaches us little.
function informationByGrade(startingGrade: number, answers: readonly Evidence[]) {
  const { grid, total } = gradePosterior(gradeToPriorTheta(startingGrade), answers);
  const points = grid.map(({ level, mass }) => ({
    level, grade: Math.max(0, Math.min(MAX_OUTCLASS_GRADE, level)), weight: mass / total,
  }));
  const mean = points.reduce((sum, point) => sum + point.grade * point.weight, 0);
  const cache = new Map<number, number>();
  return (grade: number) => {
    const cached = cache.get(grade);
    if (cached !== undefined) return cached;
    let probability = 0;
    let covariance = 0;
    for (const point of points) {
      const correctMass = point.weight * gradeSuccessChance(grade, point.level);
      probability += correctMass;
      covariance += correctMass * (point.grade - mean);
    }
    const gain = covariance ** 2 / (probability * (1 - probability));
    cache.set(grade, gain);
    return gain;
  };
}

// Scope database reads to reachable items. Repeated successes or misses
// can escape a bad starting grade, but a single guess cannot skip a tier.
export function sprintWindow(startingGrade: number, history: readonly Evidence[]) {
  const answered = history.filter(response => response.correct !== null);
  const last = answered.at(-1);
  const previous = last?.itemGrade ?? startingGrade;
  const streak = answered.length > 1 && answered.at(-2)?.correct === last?.correct;
  const step = answered.length === 1 ? 2 : streak ? 4 : 3;
  return {
    min: Math.max(0, previous - (!last ? 2 : last.correct ? 2 : step)),
    max: Math.min(MAX_OUTCLASS_GRADE, previous + (!last ? 2 : last.correct ? step : 2)),
  };
}

export function selectSprintItem<T extends AdaptiveItem>(
  items: readonly T[], startingGrade: number, history: readonly Evidence[],
): T | undefined {
  const seen = new Set(history.map(response => response.item_id));
  const { min, max } = sprintWindow(startingGrade, history);
  const pool = items.filter(item => !seen.has(item.id) && (item.quality ?? 1) >= 0.5 && item.grade >= min && item.grade <= max);
  if (!pool.length) return;
  const answered = history.filter(response => response.correct !== null);
  const last = answered.at(-1);
  const strands = new Set(answered.map(response => response.strandId));
  const sampled = new Map<string, number>();
  for (const response of answered) sampled.set(response.skill_node_id, 1 + (sampled.get(response.skill_node_id) ?? 0));
  const gain = informationByGrade(startingGrade, answered);
  const peak = Math.max(0.001, ...pool.map(item => gain(item.grade)));
  const lastGrade = last?.itemGrade ?? startingGrade;
  const hits = answered.filter(a => a.correct).map(a => a.itemGrade ?? startingGrade);
  const misses = answered.filter(a => !a.correct).map(a => a.itemGrade ?? startingGrade);
  const lower = Math.max(...hits);
  const upper = Math.min(...misses);
  const bracket = hits.length && misses.length && lower < upper;
  function rank(item: T) {
    const times = sampled.get(item.skillNodeId) ?? 0;
    const fresh = times === 0;
    const newStrand = item.strandId && !strands.has(item.strandId);
    let score = (item.quality ?? 1) * 0.65 + (item.preference ?? 0) - times * 0.75;
    if (!last) return score - Math.abs(item.grade - startingGrade);
    score += 3 * gain(item.grade) / peak;
    if (newStrand) score += answered.length >= 2 && strands.size < 2 ? 0.6 : 0.15;
    // Look for the boundary rather than treating related skills as proven.
    if (bracket && item.grade >= lower && item.grade <= upper) score += 0.55;
    if (!hits.length || !misses.length) {
      if ((item.grade - lastGrade) * (last.correct ? 1 : -1) > 0) score += 0.55;
    }
    if (fresh && !last.correct && last.prerequisiteIds?.includes(item.skillNodeId) && item.grade <= lastGrade) score += 0.65;
    if (fresh && last.correct && item.prerequisiteIds?.includes(last.skill_node_id) && item.grade >= lastGrade) score += 0.35;
    return score;
  }
  return pool.map(item => ({ item, score: rank(item) }))
    .sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id))[0].item;
}
