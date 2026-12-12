import { z } from "zod";
import { diagnosticUuidSchema, type DiagnosticNextStep } from "./diagnostic-contract";
import { subjectIds } from "./generation/schemas";
import { MAX_OUTCLASS_GRADE, MIN_OUTCLASS_GRADE } from "./grades";
import { topicGamePreview } from "./topic-games";
import { topicGraph } from "./topic-graphs";
import type { OutclassMasteryStatus, OutclassSkillNode } from "./types";

type Node = Pick<OutclassSkillNode, "id" | "title" | "subject_id" | "slug" | "prerequisite_ids" | "grade_equivalent">;
type Skill = { id: string; status: OutclassMasteryStatus; missed: boolean };
type Kind = DiagnosticNextStep["kind"];
const priority = { practice: 1, check: 2, challenge: 3 };

const catalogNode = z.object({
  id: diagnosticUuidSchema,
  title: z.string().trim().min(1).max(160),
  subject_id: z.enum(subjectIds),
  slug: z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  prerequisite_ids: z.array(diagnosticUuidSchema),
  grade_equivalent: z.number().min(MIN_OUTCLASS_GRADE).max(MAX_OUTCLASS_GRADE),
});

// Walk each edge once. An untested prerequisite can connect two observations,
// but a missed prerequisite never releases its dependents. Missing links and
// cycles stay out of the queue, even on a branch with several prerequisites.
function reachable(nodes: Iterable<Node>, actions: Map<string, Kind>) {
  const pending = new Map<string, number>();
  const children = new Map<string, Node[]>();
  const ready: Node[] = [];
  for (const node of nodes) {
    pending.set(node.id, node.prerequisite_ids.length);
    if (!node.prerequisite_ids.length) ready.push(node);
    for (const id of node.prerequisite_ids) {
      if (!children.has(id)) children.set(id, []);
      children.get(id)!.push(node);
    }
  }
  for (const node of ready) {
    if (actions.get(node.id) === "practice") continue;
    for (const child of children.get(node.id) ?? []) {
      const left = pending.get(child.id)! - 1;
      pending.set(child.id, left);
      if (!left) ready.push(child);
    }
  }
  return ready;
}

export function diagnosticNextSteps(nodes: readonly Node[], skills: readonly Skill[]): DiagnosticNextStep[] {
  const byId = new Map<string, Node>();
  for (const input of nodes) {
    const node = catalogNode.safeParse(input).data;
    if (node) byId.set(node.id, node);
  }
  const actions = new Map<string, Kind>();
  for (const { id, status, missed } of skills) {
    if (!byId.has(id) || typeof missed !== "boolean" || !["gap", "in_progress", "mastered"].includes(status)) continue;
    const kind = missed || status === "gap" ? "practice" : status === "mastered" ? "challenge" : "check";
    const previous = actions.get(id);
    if (!previous || priority[kind] < priority[previous]) actions.set(id, kind);
  }

  // A missed foundation that could explain a second miss takes precedence
  // over an unrelated miss, even when the skills have similar grade labels.
  const foundations = new Set<string>();
  const needsWork = new Set<Node["subject_id"]>();
  for (const [id, kind] of actions) {
    const node = byId.get(id)!;
    if (kind !== "challenge") needsWork.add(node.subject_id);
    if (kind !== "practice") continue;
    for (const parent of node.prerequisite_ids) foundations.add(parent);
  }
  for (const id of foundations) {
    for (const parent of byId.get(id)?.prerequisite_ids ?? []) foundations.add(parent);
  }

  const candidates = reachable(byId.values(), actions).flatMap(node => {
    const kind = actions.get(node.id);
    if (!kind || (kind === "challenge" && needsWork.has(node.subject_id))) return [];
    const rank = kind === "practice" && foundations.has(node.id) ? 0 : priority[kind];
    const grade = kind === "practice" ? node.grade_equivalent : -node.grade_equivalent;
    return [{ node, kind, rank, grade }];
  }).sort((a, b) => a.rank - b.rank || a.grade - b.grade
    || a.node.slug.localeCompare(b.node.slug) || a.node.id.localeCompare(b.node.id));

  return subjectIds.flatMap(subject => {
    const pick = candidates.find(candidate => candidate.node.subject_id === subject);
    if (!pick) return [];
    const { id, slug, title } = pick.node;
    return [{ id, slug, title, subject, kind: pick.kind, graph: !!topicGraph(slug), game: topicGamePreview(slug) }];
  });
}
