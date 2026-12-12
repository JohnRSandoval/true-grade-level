import type { DashboardNode, SubjectGrades } from "./dashboard";
import { prerequisiteMastery } from "./mastery-graph";
import { starterPracticeSteps } from "./skill-practice-steps";
import { strandFor } from "./strands";
import { isAssessedSubject } from "./subjects";
import { topicGraph } from "./topic-graphs";
import type { OutclassSubjectId } from "./types";

type Discovery = {
  nodes: DashboardNode[];
  grades: SubjectGrades;
  focus: OutclassSubjectId[];
  currentGrade: number | null;
  subject?: OutclassSubjectId;
  exclude?: string[];
};

export type DiscoveredTopic = {
  slug: string;
  title: string;
  subject: OutclassSubjectId;
  reason: string;
};

function reason(node: DashboardNode, parent?: DashboardNode): string {
  const action = starterPracticeSteps[node.slug]?.[0];
  const strand = strandFor(node.slug);
  const link = parent?.status === "mastered" ? `You’ve mastered “${parent.title}”.`
    : parent ? `This builds on “${parent.title}”.`
    : strand.title !== "Other skills" ? `Explore ${strand.title}.` : "Try a short check to find your starting point.";
  return action && link.length + action.length < 114 ? link + " " + action + "." : link;
}

export function discoverTopics({ nodes, grades, focus, currentGrade, subject, exclude = [] }: Discovery): DiscoveredTopic[] {
  const proof = prerequisiteMastery(nodes);
  const byId = new Map(nodes.map(node => [node.id, node]));
  const omitted = new Set(exclude);
  const explored = new Set<string>();
  const peaks = new Map<OutclassSubjectId, number>();
  for (const node of nodes) {
    if (proof.get(node.id)?.status !== "unmapped") explored.add(strandFor(node.slug).id);
    if (node.status === "mastered") {
      peaks.set(node.subject_id, Math.max(node.grade_equivalent, peaks.get(node.subject_id) ?? 0));
    }
  }

  // Every seeded subject starts in kindergarten. An untested foundation
  // can be explored, but an observed obstacle on either side of a join
  // blocks all dependent topics. Missing edges and cycles also fail closed.
  const usable = new Map<string, boolean>();
  function canExplore(id: string): boolean {
    if (usable.has(id)) return usable.get(id)!;
    usable.set(id, false);
    const node = byId.get(id);
    if (!node || node.status === "gap" || node.status === "in_progress" || node.missedPrompts?.length) return false;
    const ready = node.prerequisite_ids.every(canExplore);
    usable.set(id, ready);
    return ready;
  }

  const candidates = nodes.flatMap(node => {
    const id = node.subject_id;
    if (!isAssessedSubject(id) || (subject && subject !== id) || omitted.has(node.slug) || proof.get(node.id)?.status !== "unmapped"
      || !canExplore(node.id)) return [];
    const level = grades[id] ?? currentGrade ?? peaks.get(id) ?? 6;
    const offset = node.grade_equivalent - level;
    if (offset < -2 || offset > 1) return [];
    const strand = strandFor(node.slug).id;
    const parents = node.prerequisite_ids.map(key => byId.get(key)!)
      .sort((a, b) => Number(b.status === "mastered") - Number(a.status === "mastered")
        || b.grade_equivalent - a.grade_equivalent || a.slug.localeCompare(b.slug));
    const parent = parents[0];
    const score = (focus.includes(id) ? 2 : 0) + (parent?.status === "mastered" ? 1.5 : 0)
      + (explored.has(strand) ? 0 : 1) - 2 * Math.abs(offset);
    return [{ node, parent, strand, score, graph: !!topicGraph(node.slug) }];
  });

  // Spread comparable choices across subjects and strands. A focused request
  // still gets useful alternatives even if only one strand is available.
  const result: DiscoveredTopic[] = [];
  while (candidates.length && result.length < 3) {
    candidates.sort((a, b) => b.score - a.score || Number(b.graph) - Number(a.graph)
      || a.node.slug.localeCompare(b.node.slug));
    const { node, parent, strand } = candidates.shift()!;
    if (omitted.has(node.slug)) continue;
    result.push({ slug: node.slug, title: node.title, subject: node.subject_id, reason: reason(node, parent) });
    omitted.add(node.slug);
    for (const option of candidates) {
      if (!subject && option.node.subject_id === node.subject_id) option.score -= 3;
      if (option.strand === strand) option.score -= 3;
    }
  }
  return result;
}
