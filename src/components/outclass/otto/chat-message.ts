import { labs, type LabKey } from "@/lib/outclass/labs/catalog";
import { labIntent } from "@/lib/outclass/labs/intent";
import type { GraphPrediction } from "@/lib/outclass/graph-predictions";
import type { GameRounds, OttoActivityData } from "@/lib/outclass/otto-activity";
import { topicIntent } from "@/lib/outclass/topic-intent";
import type { TopicAction, TopicChoice, TopicDeck, TopicRequest } from "@/lib/outclass/topic-chat";
import type { ChatPlan } from "@/lib/outclass/path/chat-plan";

export type Turn = {
  role: "user" | "assistant";
  content: string;
  guide?: boolean;
  activity?: OttoActivityData;
  retryRounds?: GameRounds;
  prediction?: GraphPrediction;
  plan?: ChatPlan;
  makePlan?: boolean;
  topics?: TopicDeck;
  labChoices?: TopicChoice[];
  lab?: { key: LabKey; topic: TopicChoice };
  returnLab?: number;
  topicRequest?: TopicRequest;
  selectedTopic?: string;
  photos?: string[];
  pageCount?: number;
};

export type PlanSelection = { title: string; slug: string; minutes: number };

export function browseTopics(turns: Turn[], subject?: TopicDeck["subject"]): TopicRequest {
  const exclude = [...new Set(turns.flatMap(t => t.topics?.choices.map(c => c.slug) ?? []))].slice(-200);
  return { kind: "browse", subject, exclude };
}

export function currentChoice(turn: Turn) {
  const topics = turn.topics?.choices;
  return topics?.find(choice => choice.slug === turn.selectedTopic) ?? topics?.[0];
}

// Keep quick switches tied to the activity just launched, even if a learner
// changes the selection on an earlier card or starts a second set of topics.
export function activityTopic(turns: Turn[], resultChoice?: TopicChoice): TopicChoice | undefined {
  const request = turns.at(-2)?.topicRequest;
  if (!request || !("slug" in request)) return;
  const reply = turns.at(-1);
  if (reply?.lab?.topic.slug === request.slug) return reply.lab.topic;
  // An assessment card is local and has no fabricated assistant turn.
  if (resultChoice?.slug === request.slug && (reply?.activity || reply?.plan)) return resultChoice;
  if (!reply?.activity) return;
  for (const turn of turns) {
    if (turn.lab?.topic.slug === request.slug) return turn.lab.topic;
    const choice = turn.topics?.choices.find(item => item.slug === request.slug);
    if (choice) return choice;
  }
}

export function chatTopicRequest(turns: Turn[], question: string, resultChoice?: TopicChoice): TopicRequest | undefined {
  const last = turns.at(-1);
  const intent = topicIntent(question, !!last?.topics);
  if (intent) {
    const previous = intent.more && turns.findLast(t => t.topics)?.topics;
    return browseTopics(turns, intent.subject ?? (previous ? previous.subject : undefined));
  }
  const choice = last ? currentChoice(last) ?? activityTopic(turns, resultChoice) : resultChoice;
  const lab = labIntent(question, choice, last?.labChoices);
  if (lab) return lab;
  if (!choice) return;
  // A spoken game title can identify any card Otto just read aloud. Only
  // accept a whole command, so a question about the game stays a question.
  if (question.length <= 180) {
    const normalize = (text: string) => text.toLowerCase().replace(/[‘’']/g, "").replace(/\s+/g, " ").trim()
      .replace(/(?:,? please)?[?!.]*$/, "");
    const command = normalize(question).replace(/^(?:otto,? )?(?:(?:can|could|would) (?:we|you) |lets )?(?:please )?/, "");
    if (choice.game && /^(?:play|(?:play|start) (?:this|that|the|a) game|play it)$/.test(command)) {
      return { kind: "game", slug: choice.slug };
    }
    const named = (last?.topics?.choices ?? [choice]).find(c => c.game && command === "play " + normalize(c.game.title));
    if (named) return { kind: "game", slug: named.slug };
  }
  const action = question.toLowerCase().trim().match(/^(?:(?:play|make|give|start|show|build)(?: me)? (?:a |the )?)?(game|graph|lesson|plan)(?: it| please)?[?!.]*$/);
  if (action && (action[1] !== "graph" || choice.graph)) return { kind: action[1] as TopicAction, slug: choice.slug };
}

// Reconstruct just the information needed for follow-ups. Earlier photos,
// answer keys, learner identifiers and the internal path snapshot stay local.
export function chatMessage(turns: Turn[], edits: ReadonlyMap<Turn, PlanSelection>) {
  const last = turns.at(-1);
  return {
    ...(last?.topicRequest && { topic_request: last.topicRequest }),
    ...(last?.makePlan && { make_plan: true }),
    ...(last?.photos?.length && { photos: { images: last.photos, consent: true } }),
    turns: turns.slice(-13).map(turn => {
      const { role, content, activity, plan } = turn;
      let note = "";
      if (turn.topics) {
        const current = currentChoice(turn);
        const titles = turn.topics.choices.map(choice => choice.title);
        if (current) note = "[Topics offered: " + titles.join(" | ") + ". Current selection: " + current.title + "]";
      } else if (turn.lab) {
        const title = labs.find(lab => lab.key === turn.lab?.key)?.title;
        if (title) note = "[Math lab · " + title + " · " + turn.lab.topic.title + "]";
      } else if (plan) {
        const choice = edits.get(turn);
        note = "[Study plan · " + (choice?.title ?? plan.goal.title) + " · " + (choice?.slug ?? plan.goal.slug)
          + " · " + (choice?.minutes ?? plan.weeklyMinutes) + " minutes per week]";
      } else if (activity) {
        const details = activity.kind === "graph" ? activity : activity.kind === "game"
          ? activity.rounds.map(r => r.prompt) : activity.steps.map(s => [s.heading, s.check?.prompt]);
        note = "[" + activity.kind + " · " + activity.title + "] " + JSON.stringify(details);
      } else if (turn.pageCount && turn !== last) {
        note = "[Earlier photos omitted: " + turn.pageCount + "]";
      }
      return { role, content: note ? (content + "\n" + note).slice(0, 2000) : content };
    }),
  };
}
