import type { DashboardNode } from "./dashboard";
import { choiceQuality } from "./choice-quality";
import type { GenerationProvider } from "./generation/provider";
import { GenerationError } from "./generation/service";
import { gameSchema, lessonSchema, usableActivity, type OttoActivityData } from "./otto-activity";
import { graphPrediction } from "./graph-predictions";
import { topicGraph } from "./topic-graphs";
import { topicGame, topicRetryRounds } from "./topic-games";
import { skillPracticeSteps } from "./skill-practice-steps";
import type { TopicAction } from "./topic-chat";

// A short visual introduction for learners who discover quadratics on their map.
const quadraticLesson: OttoActivityData = {
  kind: "lesson", title: "From square tiles to a curve", steps: [
    { heading: "Build a square", body: "Picture a square with 3 rows of 3 tiles. It takes $3^2=9$ tiles. Stretch each side to 4 tiles.",
      check: { prompt: "How many tiles fill the larger square?", options: ["12", "16", "8", "15"], correctIndex: 1,
        explanation: "Count 4 rows of 4 tiles. The area is $4 \\times 4=16$." } },
    { heading: "Try the other side of zero", body: "Now let $x$ be any number. The rule $y=x^2$ still multiplies $x$ by itself.",
      check: { prompt: "When $x=-3$, what is $y$?", options: ["−9", "−6", "9", "6"], correctIndex: 2,
        explanation: "Two negatives multiply to a positive. $(-3)(-3)=9$, just like $3 \\times 3$." } },
    { heading: "Find the mirror", body: "Plot $(0,0)$ and the pairs $(-1,1)$ and $(1,1)$, $(-2,4)$ and $(2,4)$. The points trace a U-shaped curve called a parabola.",
      check: { prompt: "Which point is the mirror of $(5,25)$ across the vertical axis?", options: ["(−5, 25)", "(5, −25)", "(−5, −25)"], correctIndex: 0,
        explanation: "The horizontal coordinate changes sign. The height stays at 25 because $(-5)^2=5^2$." } },
  ],
};

type ActivityKind = Exclude<TopicAction, "plan" | "lab">;

function generatedActivity(value: unknown) {
  const activity = usableActivity(value);
  if (!activity || activity.kind === "graph") return;
  const checks = activity.kind === "game" ? activity.rounds : activity.steps.flatMap(step => step.check ?? []);
  const prompts = new Set<string>();
  for (const { prompt, options, correctIndex } of checks) {
    // Keep mathematical signs and exponents. Adding and subtracting the
    // same numbers make different challenges despite identical words.
    const key = prompt.normalize("NFC").toLowerCase().replace(/\s+/gu, " ")
      .replace(/^\*\*(.+)\*\*$/u, "$1").replace(/[.!?。？！]+$/u, "").trim();
    if (prompts.has(key)) return;
    prompts.add(key);
    // The bank screen expects exactly four options. Short checks with two
    // or three choices have already passed usableActivity's validation.
    if (options.length === 4 && choiceQuality(options, correctIndex) < 0.5) return;
  }
  return activity;
}

export async function topicActivity(node: DashboardNode, kind: ActivityKind,
  strengths: { title: string; subject_id: string }[], provider: GenerationProvider | null, signal: AbortSignal) {
  const preset = kind === "graph" ? topicGraph(node.slug) : kind === "game" ? topicGame(node.slug)
    : node.slug === "math-quadratics" ? quadraticLesson : undefined;
  let activity = usableActivity(preset);
  if (kind === "graph" && !activity) throw new GenerationError(400, "This topic doesn’t have a graph. Choose a game or lesson.");
  if (!activity && provider) {
    // Only the selected skill and teaching context enter this new exercise.
    // A previous worksheet, check, or plan cannot redirect the activity.
    const input = {
      requested_tool: kind, topic: node.title, subject: node.subject_id, level: node.tier,
      teaching_steps: skillPracticeSteps(node), mastered_skills: strengths,
      task: "Create an original standalone " + kind + " on the selected topic. Return only the activity itself. Start with an approachable example, then ask the learner to apply the idea in a different setting. Give each check a distinct prompt and match answer lengths and specificity.",
    };
    try {
      const result = kind === "game" ? await provider(gameSchema, "topic_game", input)
        : await provider(lessonSchema, "topic_lesson", input);
      activity = generatedActivity(typeof result === "string" ? JSON.parse(result) : result);
    } catch {
      signal.throwIfAborted();
    }
  }
  if (!activity || activity.kind !== kind)
    throw new GenerationError(503, "I couldn’t build that " + kind + ". Try again or choose another activity.");
  return { reply: kind === "game" ? "Let’s play! Pick an answer to start."
    : kind === "graph" ? "Check each target point to unlock a follow-up question." : "Try this one step at a time.", activity,
    ...(activity.kind === "graph" && activity.goalY !== null && { prediction: graphPrediction(node.slug) }),
    ...(preset && activity.kind === "game" && { retryRounds: topicRetryRounds(node.slug, activity) }) };
}
