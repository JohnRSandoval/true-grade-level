import type { OttoActivityData } from "@/lib/outclass/otto-activity";
import type { ChatPlan } from "@/lib/outclass/path/chat-plan";

export type Turn = {
  role: "user" | "assistant";
  content: string;
  guide?: boolean;
  activity?: OttoActivityData;
  plan?: ChatPlan;
  makePlan?: boolean;
  photos?: string[];
  pageCount?: number;
};

export type PlanSelection = { title: string; slug: string; minutes: number };

// Reconstruct just the information needed for follow-ups. Earlier photos,
// answer keys, learner identifiers and the internal path snapshot stay local.
export function chatMessage(turns: Turn[], edits: ReadonlyMap<Turn, PlanSelection>) {
  const last = turns.at(-1);
  return {
    ...(last?.makePlan && { make_plan: true }),
    ...(last?.photos?.length && { photos: { images: last.photos, consent: true } }),
    turns: turns.slice(-13).map(turn => {
      const { role, content, activity, plan } = turn;
      let note = "";
      if (plan) {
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
