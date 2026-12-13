import { maxSprintQuestions, type SprintResult } from "@/lib/sprint/contract";
import { z } from "zod";
import { dashboardBridges, graphForLearner } from "./dashboard";
import { diagnosticProficiency } from "./diagnostic-mastery";
import { subjectIds } from "./generation/schemas";
import type { OutclassSkillNode, OutclassSubjectId, OutclassTransferEdge } from "./types";

export const sprintBaselineResponses = z.array(z.object({
  item_id: z.uuid(),
  skill_node_id: z.uuid(),
  subject: z.enum(subjectIds),
  correct: z.boolean().nullable(),
  choice: z.number().int().min(0).max(3).nullable(),
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
  skillTitle: z.string().min(1),
})).max(maxSprintQuestions);
export type SprintBaselineAnswer = z.infer<typeof sprintBaselineResponses>[number];
type ImportEvidence = Pick<SprintBaselineAnswer, "skill_node_id" | "subject" | "correct">;

function sprintImportFocus(responses: ImportEvidence[]) {
  const counts = new Map<OutclassSubjectId, { misses: number; answers: number }>();
  for (const { subject, correct } of responses) {
    if (correct === null) continue;
    const count = counts.get(subject) ?? { misses: 0, answers: 0 };
    count.answers++;
    if (!correct) count.misses++;
    counts.set(subject, count);
  }
  return [...counts.entries()]
    .sort(([, left], [, right]) => right.misses - left.misses || right.answers - left.answers)
    .slice(0, 3).map(([subject]) => subject);
}

export function sprintImportSummary(result: SprintResult) {
  const peak = Object.entries(result.subjects).flatMap(([id, subject]) => subject.grade === null ? [] : [{
    id, title: subject.title, grade: subject.grade, score: subject.score,
  }]).sort((left, right) => right.grade - left.grade || (right.score ?? -1) - (left.score ?? -1))[0] ?? null;
  return { peak, focusSubjects: sprintImportFocus(result.responses) };
}

export function sprintImportStates(responses: ImportEvidence[], nodes: OutclassSkillNode[]) {
  const byId = new Map(nodes.map(node => [node.id, node]));
  return diagnosticProficiency(responses.flatMap(response => {
    const skill = byId.get(response.skill_node_id);
    return skill?.subject_id === response.subject ? [{ ...response, prerequisiteIds: skill.prerequisite_ids }] : [];
  }));
}

export function sprintImportPreview(result: SprintResult, nodes: OutclassSkillNode[], edges: OutclassTransferEdge[]) {
  return { ...sprintImportSummary(result), bridge: sprintImportBridge(result.responses, nodes, edges) };
}

export function sprintImportBridge(responses: ImportEvidence[], nodes: OutclassSkillNode[], edges: OutclassTransferEdge[]) {
  const graph = graphForLearner(nodes, sprintImportStates(responses, nodes));
  return dashboardBridges(graph, edges, sprintImportFocus(responses))[0] ?? null;
}
