import { prerequisiteMastery } from "./mastery-graph";
import { dependentSkills } from "./learning-plan";
import { strandFor } from "./strands";
import { MAX_OUTCLASS_GRADE, MIN_OUTCLASS_GRADE } from "./grades";
import { lessonRouteId } from "./lessons/route-id";
import { outclassPath } from "./routing";
import { assessmentSubjects, starterSubjects, type SubjectOption } from "./subjects";
import type {
  Json, OutclassMasteryStatus, OutclassSkillNode, OutclassSubjectId, OutclassTransferEdge, OutclassWidget,
} from "./types";

type LearnerState = { skill_node_id: string; mastery_prob: number; status: OutclassMasteryStatus; missedPrompts?: string[] };
type Diagnostic = { completed_at: string | null; subject_scores_json: Record<string, Json | undefined> };
export type SubjectGrades = Record<string, number | null>;
export type DashboardNode = OutclassSkillNode & { status: OutclassMasteryStatus; masteryProbability: number; missedPrompts?: string[] };
export type DashboardBridge = {
  source: DashboardNode;
  target: DashboardNode;
  concept: string;
  widget: OutclassWidget;
};

export function dashboardLessonPath(bridge: DashboardBridge, brandedHost: boolean) {
  return outclassPath("/learn/" + lessonRouteId(bridge.source.id, bridge.target.id, bridge.widget), brandedHost);
}

export function alternateDashboardBridges(bridges: DashboardBridge[], focus: OutclassSubjectId[]) {
  const [hero, ...remaining] = bridges;
  const seen = new Set(hero ? [hero.target.subject_id] : []);
  const alternates: DashboardBridge[] = [];
  const ranked = [...remaining].sort((left, right) =>
    Number(focus.includes(right.target.subject_id)) - Number(focus.includes(left.target.subject_id)));
  for (const bridge of ranked) {
    if (seen.has(bridge.target.subject_id)) continue;
    alternates.push(bridge);
    if (alternates.length === 2) return alternates;
    seen.add(bridge.target.subject_id);
  }
  return [...alternates, ...ranked.filter(bridge => !alternates.includes(bridge))].slice(0, 2);
}

export function dashboardBadgeProgress(
  nodes: DashboardNode[], sessions: Diagnostic[], streak: number, grade: number | null,
  catalog: readonly SubjectOption[] = starterSubjects,
) {
  const mastered = nodes.filter(node => node.status === "mastered");
  const core = assessmentSubjects(catalog);
  const coreIds = new Set(core.map(subject => subject.id));
  const subjects = new Set(mastered.map(node => node.subject_id).filter(id => coreIds.has(id))).size;
  const diagnosticResults = sessions.map(session => Object.values(diagnosticGrades(session, core)).filter(value => value !== null));
  const mapped = Math.max(0, ...diagnosticResults.map(result => result.length));
  const gradeLeap = grade === null ? 0 : Math.floor(Math.max(0, ...diagnosticResults.flat().map(result => result - grade)));
  return {
    "first-mastery": { value: mastered.length, target: 1 },
    "five-skills": { value: mastered.length, target: 5 },
    "three-subjects": { value: subjects, target: 3 },
    ...(core.length > 0 && { "six-subjects": { value: subjects, target: core.length } }),
    "three-day-streak": { value: streak, target: 3 },
    "seven-day-streak": { value: streak, target: 7 },
    ...(core.length > 0 && { "polymath-explorer": { value: mapped, target: core.length } }),
    "grade-leap": { value: gradeLeap, target: 2 },
  };
}

export function diagnosticGrades(session?: Diagnostic, subjects: readonly SubjectOption[] = starterSubjects): SubjectGrades {
  return Object.fromEntries(subjects.map(({ id: subject }) => {
    const score = session?.subject_scores_json[subject];
    const grade = score && !Array.isArray(score) && typeof score === "object" ? score.grade_equivalent : null;
    const valid = typeof grade === "number" && Number.isFinite(grade)
      && grade >= MIN_OUTCLASS_GRADE && grade <= MAX_OUTCLASS_GRADE;
    return [subject, valid ? grade : null];
  }));
}

export function dashboardGrades(
  nodes: DashboardNode[], session?: Diagnostic, subjects: readonly SubjectOption[] = starterSubjects, sprint?: Diagnostic,
): SubjectGrades {
  const grades = diagnosticGrades(session, subjects);
  if (sprint) {
    const sampled = diagnosticGrades(sprint, subjects);
    for (const { id } of subjects) grades[id] ??= sampled[id];
  }
  // An isolated advanced skill is a strength, not evidence of an entire
  // subject at that level. Larger jumps need support from a second strand.
  for (const subject of Object.keys(grades)) {
    const byStrand = new Map<string, number>();
    for (const node of nodes) {
      if (node.subject_id !== subject || node.status !== "mastered") continue;
      const key = strandFor(node.slug).id;
      byStrand.set(key, Math.max(byStrand.get(key) ?? 0, node.grade_equivalent));
    }
    const [peak, corroborated] = [...byStrand.values()].sort((a, b) => b - a);
    if (peak === undefined) continue;
    const estimate = grades[subject];
    if (estimate === null) grades[subject] = corroborated ?? peak;
    else grades[subject] = Math.max(estimate, Math.min(peak, estimate + 1), corroborated ?? 0);
  }
  return grades;
}

export function peakGradeDelta(grades: SubjectGrades, currentGrade: number | null) {
  if (currentGrade === null) return null;
  const scored = Object.entries(grades).flatMap(([subject, grade]) => grade === null ? [] : [{
    subject, delta: Math.round(grade - currentGrade),
  }]);
  return scored.sort((left, right) => right.delta - left.delta)[0] ?? null;
}

export function projectedGradeGain(sessions: Diagnostic[], subjects: readonly SubjectOption[] = starterSubjects) {
  const [recent, previous] = sessions;
  if (!recent?.completed_at || !previous?.completed_at) return null;
  const elapsedDays = (Date.parse(recent.completed_at) - Date.parse(previous.completed_at)) / 86_400_000;
  if (!Number.isFinite(elapsedDays) || elapsedDays < 7) return null;

  const currentGrades = diagnosticGrades(recent, subjects);
  const previousGrades = diagnosticGrades(previous, subjects);
  const changes = subjects.flatMap(({ id: subject }) => {
    const current = currentGrades[subject];
    const past = previousGrades[subject];
    return current === null || past === null ? [] : [current - past];
  });
  if (!changes.length) return null;
  return Math.round(changes.reduce((sum, value) => sum + value, 0) / changes.length * 7 / elapsedDays * 10) / 10;
}

export function graphForLearner(nodes: OutclassSkillNode[], states: LearnerState[]) {
  const bySkill = new Map(states.map(state => [state.skill_node_id, state]));
  return nodes.map(node => {
    const state = bySkill.get(node.id);
    return {
      ...node,
      status: state?.status ?? "unmapped",
      masteryProbability: state?.mastery_prob ?? 0,
      ...(state?.missedPrompts && { missedPrompts: state.missedPrompts }),
    } satisfies DashboardNode;
  });
}

const priority: Record<OutclassMasteryStatus, number> = { gap: 0, in_progress: 1, unmapped: 2, mastered: 3 };

export function dashboardBridges(nodes: DashboardNode[], edges: OutclassTransferEdge[], focus: OutclassSubjectId[]) {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const evidence = prerequisiteMastery(nodes);
  const blocked = dependentSkills(nodes);
  const ready = (target: DashboardNode) => target.status !== "mastered" && !blocked.has(target.id)
    && evidence.get(target.id)?.status !== "inferred_mastered";
  const candidates: DashboardBridge[] = [];
  for (const edge of edges) {
    const source = byId.get(edge.source_node_id);
    const target = byId.get(edge.target_node_id);
    if (source?.status === "mastered" && target && ready(target)) {
      candidates.push({ source, target, concept: edge.bridge_concept, widget: edge.recommended_widget });
    }
  }

  // A prerequisite can support a same-subject bridge when there is no mastered transfer edge.
  const explicitTargets = new Set(candidates.map(bridge => bridge.target.id));
  for (const target of nodes) {
    if (!ready(target) || explicitTargets.has(target.id)) continue;
    const source = target.prerequisite_ids.map(id => byId.get(id))
      .filter((node): node is DashboardNode => node?.status === "mastered")
      .sort((left, right) => right.grade_equivalent - left.grade_equivalent)[0];
    if (source) candidates.push({
      source, target, widget: "visual_bridge",
      concept: `Apply what you know about “${source.title}” to practice “${target.title}.”`,
    });
  }

  const sorted = candidates.sort((left, right) =>
    priority[left.target.status] - priority[right.target.status]
    || Number(focus.includes(right.target.subject_id)) - Number(focus.includes(left.target.subject_id))
    || Number(right.source.subject_id !== right.target.subject_id) - Number(left.source.subject_id !== left.target.subject_id)
    || Math.abs(left.target.grade_equivalent - left.source.grade_equivalent)
       - Math.abs(right.target.grade_equivalent - right.source.grade_equivalent)
    || left.target.masteryProbability - right.target.masteryProbability
    || left.target.slug.localeCompare(right.target.slug)
    || left.source.slug.localeCompare(right.source.slug));
  const byTarget = new Map<string, DashboardBridge>();
  for (const bridge of sorted) {
    if (!byTarget.has(bridge.target.id)) byTarget.set(bridge.target.id, bridge);
  }
  return [...byTarget.values()];
}
