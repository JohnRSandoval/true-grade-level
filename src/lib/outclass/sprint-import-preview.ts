import type { SprintResult } from "@/lib/sprint/contract";
import { z } from "zod";
import { dashboardBridges, graphForLearner, type DashboardBridge, type DashboardNode } from "./dashboard";
import { subjectIds } from "./generation/schemas";
import type { OutclassMasteryStatus, OutclassSkillNode, OutclassSubjectId, OutclassTransferEdge } from "./types";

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
})).max(18);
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

function sprintImportStates(responses: ImportEvidence[]) {
  const counts = new Map<string, { correct: number; incorrect: number }>();
  for (const { skill_node_id, correct } of responses) {
    if (correct === null) continue;
    const count = counts.get(skill_node_id) ?? { correct: 0, incorrect: 0 };
    if (correct) count.correct++;
    else count.incorrect++;
    counts.set(skill_node_id, count);
  }
  return [...counts].map(([skill_node_id, { correct, incorrect }]) => {
    const status: OutclassMasteryStatus = correct === 0 ? "gap" : incorrect === 0 ? "mastered" : "in_progress";
    return { skill_node_id, status, mastery_prob: status === "mastered" ? .85 : status === "gap" ? .25 : .5 };
  });
}

export function sprintImportPreview(result: SprintResult, nodes: OutclassSkillNode[], edges: OutclassTransferEdge[]) {
  return { ...sprintImportSummary(result), bridge: sprintImportBridge(result.responses, nodes, edges) };
}

export function sprintImportBridge(responses: ImportEvidence[], nodes: OutclassSkillNode[], edges: OutclassTransferEdge[]) {
  const graph = graphForLearner(nodes, sprintImportStates(responses));
  return dashboardBridges(graph, edges, sprintImportFocus(responses))[0] ?? null;
}

export function savedSprintBridge(responses: ImportEvidence[], nodes: DashboardNode[], edges: OutclassTransferEdge[], bridges: DashboardBridge[]) {
  const original = sprintImportBridge(responses, nodes, edges);
  if (original && nodes.some(node => node.id === original.source.id && node.status === "mastered")
    && nodes.some(node => node.id === original.target.id && node.status !== "mastered")) return original;
  return bridges[0] ?? null;
}
