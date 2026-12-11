import type { SkillOutcome } from "./achievements";
import type { DiagnosticResponse, Evidence, SubjectEstimate, SubjectRecord } from "./adaptive";
import type { OutclassUserSkillState } from "./types";

type Observation = Pick<DiagnosticResponse, "skill_node_id" | "subject"> & {
  correct?: boolean | null;
  prerequisiteIds?: readonly string[];
};

export function summarizeProbes(history: readonly Observation[]) {
  const totals = new Map<string, {
    subject: Observation["subject"]; right: number; wrong: number;
    prerequisiteIds: readonly string[]; successorPassed: boolean; successorMissed: boolean;
  }>();
  for (const response of history) {
    if (typeof response.correct !== "boolean") continue;
    const skill = totals.get(response.skill_node_id) ?? {
      subject: response.subject, right: 0, wrong: 0, prerequisiteIds: response.prerequisiteIds ?? [],
      successorPassed: false, successorMissed: false,
    };
    if (response.correct) skill.right++;
    else skill.wrong++;
    totals.set(response.skill_node_id, skill);
  }
  // Only corroborate a directly tested foundation. Never infer new states by
  // walking the graph, and never erase a miss with a success farther up it.
  for (const skill of totals.values()) {
    for (const id of skill.prerequisiteIds) {
      const foundation = totals.get(id);
      if (!foundation || foundation.subject !== skill.subject) continue;
      if (skill.wrong === 0) foundation.successorPassed = true;
      if (skill.right === 0) foundation.successorMissed = true;
    }
  }
  return totals;
}

type Previous = Pick<OutclassUserSkillState, "skill_node_id" | "status" | "mastery_prob">;

// Keep the neutral-prior case aligned with migration 029 for sprint imports.
export function diagnosticProficiency(
  evidence: readonly Observation[], previous: readonly Previous[] = [],
): (Omit<SkillOutcome, "irt_theta"> & { subject: Observation["subject"] })[] {
  const existing = new Map(previous.map(state => [state.skill_node_id, state]));
  const totals = summarizeProbes(evidence);
  return [...totals].map(([skill_node_id, result]) => {
    const { right, wrong, successorPassed, successorMissed, prerequisiteIds, subject } = result;
    const old = existing.get(skill_node_id);
    const prior = Math.min(0.8, Math.max(0.35, old?.mastery_prob ?? 0.5));
    // Direct answers carry the largest weight. Adjacent successes supply
    // weaker support, and contradictory evidence requires another check.
    const odds = prior / (1 - prior) * (0.92 / 0.25) ** right * (0.08 / 0.75) ** wrong * (successorPassed ? 2 : 1);
    const confirmed = right > 0 && wrong === 0 && (right > 1 || successorPassed || old?.status === "mastered");
    const located = wrong > 1 || (wrong === 1 && right === 0 && !successorPassed
      && (successorMissed || prerequisiteIds.some(id => totals.get(id)?.subject === subject)));
    const mastery_prob = Math.min(confirmed ? 1 : 0.8, odds / (1 + odds));
    return {
      skill_node_id, mastery_prob, subject,
      status: mastery_prob >= 0.85 ? "mastered" : located && mastery_prob < 0.4 ? "gap" : "in_progress",
    };
  });
}

export function diagnosticOutcomes(
  scores: SubjectRecord<SubjectEstimate>, evidence: readonly Evidence[], previous: readonly Previous[],
): SkillOutcome[] {
  return diagnosticProficiency(evidence, previous).map(({ subject, ...result }) => ({
    ...result, irt_theta: scores[subject].theta,
  }));
}
