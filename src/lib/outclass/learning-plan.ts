import type { DashboardNode, SubjectGrades } from "./dashboard";
import type { OutclassSubjectId } from "./types";
import { prerequisiteMastery, type MapEvidence } from "./mastery-graph";
import { strandFor, type Strand } from "./strands";

export type StrandProgress = Strand & {
  subject: OutclassSubjectId;
  total: number;
  assessed: number;
  mastered: number;
  inProgress: number;
  gaps: number;
  inferred: number;
  untested: number;
};

export function strandProgress(nodes: DashboardNode[], evidence: Map<string, MapEvidence> = prerequisiteMastery(nodes)) {
  const groups = new Map<string, StrandProgress>();
  for (const node of nodes) {
    const strand = strandFor(node.slug);
    const group = groups.get(strand.id) ?? {
      ...strand, subject: node.subject_id, total: 0, assessed: 0, mastered: 0, inProgress: 0, gaps: 0, inferred: 0, untested: 0,
    };
    group.total++;
    if (node.status === "unmapped") {
      group.untested++;
      if (evidence.get(node.id)?.status === "inferred_mastered") group.inferred++;
    } else {
      group.assessed++;
      if (node.status === "mastered") group.mastered++;
      else if (node.status === "gap") group.gaps++;
      else group.inProgress++;
    }
    groups.set(strand.id, group);
  }
  return [...groups.values()];
}

// A known gap blocks the downstream route until it is revisited. Find every
// affected skill once, including through joins, without trusting graph order.
export function dependentSkills(nodes: readonly Pick<DashboardNode, "id" | "prerequisite_ids" | "status">[]) {
  const children = new Map<string, Set<string>>();
  const queue: string[] = [];
  for (const node of nodes) {
    if (node.status === "gap") queue.push(node.id);
    for (const parent of node.prerequisite_ids) {
      if (!children.has(parent)) children.set(parent, new Set());
      children.get(parent)!.add(node.id);
    }
  }
  const blocked = new Set<string>();
  for (const parent of queue) {
    for (const child of children.get(parent) ?? []) {
      if (blocked.has(child)) continue;
      blocked.add(child);
      queue.push(child);
    }
  }
  return blocked;
}

type Target = Pick<DashboardNode, "id" | "subject_id" | "title" | "grade_equivalent"> & { strand: Strand };
export type SkillMission = {
  kind: "repair" | "confirm" | "explore";
  target: Target;
  progress: number;
  goal: number;
  unit: string;
};

// A skill check is also available to learners without any mastered anchor.
// Each mission advances only on direct evidence. No new XP ledger or client
// counter is needed, and replaying the same check cannot add another skill.
export function skillMissions(nodes: DashboardNode[], grades: SubjectGrades, focus: OutclassSubjectId[],
  startingGrade: number | null = null): SkillMission[] {
  const evidence = prerequisiteMastery(nodes);
  const blocked = dependentSkills(nodes);
  const progress = strandProgress(nodes, evidence);
  const strands = new Map(progress.map(group => [group.id, group]));
  const mapped = new Set(nodes.filter(n => n.status !== "unmapped").map(n => n.subject_id));
  const at = (n: DashboardNode) => grades[n.subject_id] ?? startingGrade ?? 6;
  const distance = (n: DashboardNode) => Math.abs(at(n) - n.grade_equivalent);
  const rank = (a: DashboardNode, b: DashboardNode) =>
    Number(focus.includes(b.subject_id)) - Number(focus.includes(a.subject_id))
    || distance(a) - distance(b) || a.slug.localeCompare(b.slug);
  const pool = nodes.filter(n => !blocked.has(n.id) && n.status !== "mastered"
    && evidence.get(n.id)?.status !== "inferred_mastered" && (mapped.has(n.subject_id) || grades[n.subject_id] != null));
  const result: SkillMission[] = [];
  for (const kind of ["repair", "confirm", "explore"] as const) {
    const candidates = pool.filter(n => kind === "repair" ? n.status === "gap" : kind === "confirm"
      ? n.status === "in_progress" : n.status === "unmapped" && n.grade_equivalent <= at(n) + 1);
    if (kind === "explore") {
      // Sample untouched branches near the learner’s level before filling
      // distant holes or inferring that all peers of a mastered node are easy.
      const unfamiliar = (n: DashboardNode) => !strands.get(strandFor(n.slug).id)?.assessed && distance(n) <= 2;
      candidates.sort((a, b) => Number(unfamiliar(b)) - Number(unfamiliar(a)) || rank(a, b));
    } else candidates.sort(rank);
    const node = candidates[0];
    if (!node) continue;
    const { id, title, subject_id, grade_equivalent } = node;
    const strand = strandFor(node.slug);
    const group = strands.get(strand.id)!;
    const target = { id, title, subject_id, grade_equivalent, strand };
    const explore = kind === "explore";
    result.push({ kind, target, progress: explore ? group.assessed : group.mastered, goal: group.total,
      unit: explore ? "checked" : "mastered" });
  }
  return result;
}

export function skillRanks(groups: StrandProgress[]) {
  const checked = groups.filter(group => group.assessed > 0).length;
  const mastered = groups.reduce((total, group) => total + group.mastered, 0);
  const finished = groups.filter(group => group.mastered === group.total).length;
  return [
    { title: "Explorer", value: checked, unit: "topics checked", levels: [3, 8, 16, 30, groups.length] },
    { title: "Builder", value: mastered, unit: "skills mastered", levels: [2, 5, 12, 25, 50, 100, groups.reduce((n, g) => n + g.total, 0)] },
    { title: "Specialist", value: finished, unit: "topics mastered", levels: [1, 3, 6, 12, groups.length] },
  ].map(({ levels, ...rank }) => {
    const max = levels.at(-1)!;
    const targets = [...new Set(levels.filter(goal => goal > 0 && goal <= max))];
    return { ...rank, level: 1 + targets.filter(n => rank.value >= n).length,
      goal: targets.find(n => rank.value < n) ?? max, complete: max > 0 && rank.value === max };
  });
}

// Pick the earliest actionable gap in each dependency chain. Alternate topics
// before repeating a topic, and never treat a skipped or inferred skill as a miss.
export function comebackTargets(nodes: DashboardNode[]) {
  const blocked = dependentSkills(nodes);
  const pool = nodes.filter(n => !blocked.has(n.id)
    && (n.status === "gap" || (n.status === "in_progress" && n.missedPrompts?.length)));
  const supports = new Map<string, number>();
  for (const node of nodes) {
    for (const parent of node.prerequisite_ids) supports.set(parent, (supports.get(parent) ?? 0) + 1);
  }
  const round: DashboardNode[] = [];
  const topics = new Set<string>();
  while (round.length < 3 && pool.length) {
    const rank = (n: DashboardNode) => (n.status === "gap" ? 20 : 0) + (topics.has(strandFor(n.slug).id) ? 0 : 10)
      + Math.min(4, n.missedPrompts?.length ?? 0) + Math.min(4, supports.get(n.id) ?? 0);
    pool.sort((a, b) => rank(b) - rank(a) || a.grade_equivalent - b.grade_equivalent || a.slug.localeCompare(b.slug));
    const target = pool.shift()!;
    topics.add(strandFor(target.slug).id);
    round.push(target);
  }
  return round;
}

export function learningPlan(nodes: DashboardNode[], grades: SubjectGrades, focus: OutclassSubjectId[], grade?: number | null) {
  const strands = strandProgress(nodes);
  return { strands, comebackCount: comebackTargets(nodes).length, missions: skillMissions(nodes, grades, focus, grade), ranks: skillRanks(strands) };
}

// An optional, resumable subject check uses the same evidence as the map.
// A likely foundation stays in the queue until the learner tries it directly.
export function subjectCoverage(nodes: DashboardNode[], subject: string, grade: number | null, after?: string) {
  const skills = nodes.filter(n => n.subject_id === subject);
  const checked = skills.filter(n => n.status !== "unmapped");
  const previous = checked.find(n => n.id === after);
  const topics = new Set(checked.map(n => strandFor(n.slug).id));
  const missing = new Set(checked.filter(n => n.status === "gap").flatMap(n => n.prerequisite_ids));
  const evidence = prerequisiteMastery(nodes);
  const blocked = dependentSkills(nodes);
  const aim = previous ? previous.grade_equivalent + (previous.status === "mastered" ? 1 : -1) : grade ?? 6;
  // Avoid leaping from a new learner's first success into advanced material.
  // Reaching a higher grade by passing several checks raises the ceiling.
  const ceiling = Math.max(aim + 1, ...checked.filter(n => n.status === "mastered").map(n => n.grade_equivalent + 1));
  const priority = (n: DashboardNode) => {
    let score = -Math.abs(n.grade_equivalent - aim);
    if (missing.has(n.id)) score += 5;
    if (!topics.has(strandFor(n.slug).id)) score += 2;
    if (previous?.status === "mastered" && n.prerequisite_ids.includes(previous.id)) score += 3;
    if (evidence.get(n.id)?.status === "inferred_mastered") score -= 3;
    return score;
  };
  const next = skills.filter(n => n.status === "unmapped" && n.id !== after && !blocked.has(n.id)
    && n.grade_equivalent <= ceiling)
    .sort((a, b) => priority(b) - priority(a) || a.slug.localeCompare(b.slug))[0];
  return {
    subject, checked: checked.length, total: skills.length,
    gaps: checked.filter(n => n.status === "gap").length,
    next: next ? { id: next.id, title: next.title, topic: strandFor(next.slug).title } : null,
  };
}

type CheckNode = Pick<DashboardNode, "id" | "title" | "subject_id" | "status" | "prerequisite_ids" | "grade_equivalent">
  & { evidence?: MapEvidence["status"] };
export function practiceAfterCheck(nodes: CheckNode[], id: string, passed: boolean) {
  const current = nodes.find(n => n.id === id);
  if (!current) return;
  const blocked = dependentSkills(nodes);
  const candidates = nodes.filter(n => n.subject_id === current.subject_id && n.id !== id && n.status !== "mastered"
    && n.evidence !== "inferred_mastered" && !blocked.has(n.id));
  if (passed) {
    // An independent branch at the same level is preferable to an unrelated
    // jump several years up the curriculum or across subjects.
    const nearby = candidates.filter(n => n.grade_equivalent <= current.grade_equivalent + 2);
    const distance = (n: CheckNode) => Math.abs(n.grade_equivalent - current.grade_equivalent);
    return nearby.sort((a, b) => Number(b.prerequisite_ids.includes(id)) - Number(a.prerequisite_ids.includes(id))
      || Number(b.status === "gap") - Number(a.status === "gap") || distance(a) - distance(b))[0];
  }
  const byId = new Map(nodes.map(node => [node.id, node]));
  const ancestors = new Set(current.prerequisite_ids);
  for (const parent of ancestors) {
    for (const prior of byId.get(parent)?.prerequisite_ids ?? []) ancestors.add(prior);
  }
  const rank = { gap: 0, in_progress: 1, unmapped: 2, mastered: 3 };
  return candidates.filter(n => ancestors.has(n.id))
    .sort((a, b) => rank[a.status] - rank[b.status] || b.grade_equivalent - a.grade_equivalent)[0];
}
