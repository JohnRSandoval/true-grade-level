import { z } from "zod";
import type { DashboardNode, SubjectGrades } from "./dashboard";
import { subjectIds } from "./generation/schemas";
import { dependentSkills } from "./learning-plan";
import { isAssessedSubject, subjectLabels } from "./subjects";
import { discoverTopics } from "./topic-discovery";
import { topicGamePreview, type TopicGamePreview } from "./topic-games";
import { topicGraph } from "./topic-graphs";
import type { OutclassSubjectId } from "./types";

const slug = z.string().min(1).max(120).regex(/^[a-z0-9-]+$/);
export const topicRequest = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("browse"), subject: z.enum(subjectIds).optional(), exclude: z.array(slug).max(200) }),
  z.strictObject({ kind: z.literal("labs") }),
  z.strictObject({ kind: z.enum(["game", "graph", "lesson", "plan", "lab"]), slug }),
]);
export type TopicRequest = z.infer<typeof topicRequest>;
export type TopicAction = Extract<TopicRequest, { slug: string }>["kind"];
export type TopicChoice = {
  slug: string;
  title: string;
  subject: OutclassSubjectId;
  reason: string;
  graph: boolean;
  game?: TopicGamePreview;
};
export type TopicDeck = { choices: TopicChoice[]; more: boolean; subject?: OutclassSubjectId };

type Context = {
  nodes: DashboardNode[]; grades: SubjectGrades; focus: OutclassSubjectId[]; currentGrade: number | null;
  subject?: OutclassSubjectId; exclude?: string[];
};

export function topicReply(context: Context): { reply: string; topics: TopicDeck } {
  const { subject, nodes, exclude = [] } = context;
  const picks = discoverTopics(context);
  const more = picks.length > 0 && discoverTopics({ ...context, exclude: [...exclude, ...picks.map(p => p.slug)] }).length > 0;
  const name = subject ? subjectLabels[subject] + " " : "";
  let reply = picks.length === 1 ? "Here’s a new " + name + "topic. Choose how to try it."
    : "Pick a topic, then choose how to try it.";
  if (!picks.length) {
    // A full map isn't a reason to invent new skills or mislabel a gap.
    const blocked = dependentSkills(nodes);
    const review = nodes.filter(n => isAssessedSubject(n.subject_id) && (!subject || n.subject_id === subject)
      && n.status !== "unmapped" && !blocked.has(n.id) && !exclude.includes(n.slug));
    const priority = { gap: 0, in_progress: 1, mastered: 2, unmapped: 3 };
    review.sort((a, b) => priority[a.status] - priority[b.status] || a.slug.localeCompare(b.slug));
    const first = review[0];
    if (first) picks.push({ title: first.title, subject: first.subject_id, slug: first.slug,
      reason: first.status === "mastered" ? "You’ve mastered this skill. Try a fresh challenge to see what stuck."
        : "Practicing this skill can help you tackle the next topic." });
    reply = "I couldn’t find another untried " + name + "topic at your level."
      + (first ? " Want to revisit this one?" : subject ? " Try another subject." : " Tell me a skill you’d like to practice.");
  }
  const choices = picks.map(p => ({ ...p, graph: !!topicGraph(p.slug), game: topicGamePreview(p.slug) }));
  return { reply, topics: { choices, more, subject } };
}
