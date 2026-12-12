import type { DashboardNode } from "../dashboard";
import type { TopicChoice } from "../topic-chat";
import { topicGraph } from "../topic-graphs";
import { labs, type Lab } from "./catalog";

export function labForTopic(node: Pick<DashboardNode, "slug" | "subject_id">): Lab | undefined {
  if (node.subject_id !== "math") return;
  return labs.find(lab => lab.skills.some(slug => slug === node.slug));
}

export function labTopicChoice(node: DashboardNode, lab: Lab): TopicChoice {
  return { slug: node.slug, title: node.title, subject: "math", reason: lab.question, graph: !!topicGraph(node.slug) };
}

const priority = { gap: 0, in_progress: 1, unmapped: 2, mastered: 2 };

export function labMenu(nodes: readonly DashboardNode[], grade: number | null): TopicChoice[] {
  const math = new Map(nodes.filter(node => node.subject_id === "math").map(node => [node.slug, node]));
  const distance = (node: DashboardNode) => grade === null ? 0 : Math.abs(node.grade_equivalent - grade);
  const rank = (a: DashboardNode, b: DashboardNode) =>
    priority[a.status] - priority[b.status] || distance(a) - distance(b);

  // Every lab is open for exploration. Keep the catalog's default skill and
  // gallery order on ties, regardless of the order of the learner's nodes.
  return labs.flatMap(lab => {
    const [node] = lab.skills.flatMap(slug => math.get(slug) ?? []).sort(rank);
    return node ? [{ lab, node }] : [];
  }).sort((a, b) => rank(a.node, b.node)).map(({ lab, node }) => labTopicChoice(node, lab));
}
