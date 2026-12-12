import { z } from "zod";

const text = z.string().trim().min(1).max(440);
const title = z.string().trim().min(1).max(96);
const question = z.strictObject({
  prompt: text, options: z.array(z.string().min(1).max(140)).min(2).max(4),
  correctIndex: z.number().int().min(0).max(3), explanation: text,
});

const graph = z.strictObject({
  kind: z.literal("graph"), title, instruction: text,
  curve: z.enum(["linear", "quadratic", "exponential", "logarithmic"]),
  a: z.number(), b: z.number(), c: z.number(),
  xMin: z.number(), xMax: z.number(), step: z.number(), goalY: z.number().nullable(),
});

export const gameSchema = z.strictObject({ kind: z.literal("game"), title, rounds: z.array(question).min(2).max(4) });
export const lessonSchema = z.strictObject({ kind: z.literal("lesson"), title, steps: z.array(z.strictObject({
  heading: title, body: z.string().min(1).max(550), check: question.nullable(),
})).min(2).max(4) });
export const activitySchema = z.union([graph, gameSchema, lessonSchema]);
export type OttoActivityData = z.infer<typeof activitySchema>;
export type GameRounds = z.infer<typeof gameSchema>["rounds"];
// Otto proposes a catalog goal and pace. Only the server builds a path
// or decides which activities and links are available to this learner.
export const planSuggestion = z.strictObject({
  goal_slug: z.string().min(1).max(120).nullable(),
  weekly_minutes: z.union([z.literal(20), z.literal(40), z.literal(60), z.literal(90)]).nullable(),
});
export const richAnswer = z.strictObject({
  reply: z.string().min(1).max(1600), activity: activitySchema.nullable(), plan: planSuggestion.nullable(),
});

function valid(q: z.infer<typeof question>) {
  const options = q.options.map(s => s.trim().toLowerCase());
  return q.correctIndex < options.length && options.every(Boolean) && new Set(options).size === options.length;
}

export function graphValue({ curve, a, b, c }: Extract<OttoActivityData, { kind: "graph" }>, x: number) {
  return curve === "linear" ? a*x + b : curve === "quadratic" ? a*x*x + b*x + c
    : curve === "exponential" ? a * b ** x + c : a * Math.log(x) / Math.log(b) + c;
}

// Keep goal validation and the actual slider on the same grid. Track the
// slider index to avoid counting one intersection twice due to rounding.
export function graphGoalSteps(graph: Extract<OttoActivityData, { kind: "graph" }>) {
  const { xMin, xMax, step, goalY } = graph;
  const count = Math.floor((xMax - xMin) / step + 1e-8);
  const hits: number[] = [];
  if (goalY === null || !(count >= 1 && count <= 500)) return hits;
  for (let i = 0; i <= count; i++) {
    const x = Math.min(xMax, xMin + step * i);
    if (Math.abs(graphValue(graph, x) - goalY) < 1e-5) hits.push(i);
  }
  return hits;
}

// The model supplies data, never executable expressions. Bound every axis
// before passing a plot to the browser and drop impossible goal markers.
export function usableActivity(value: unknown): OttoActivityData | undefined {
  const activity = activitySchema.safeParse(value).data;
  if (!activity) return;
  if (activity.kind === "game") return activity.rounds.every(valid) ? activity : undefined;
  if (activity.kind === "lesson") return activity.steps.some(s => s.check) && activity.steps.every(s => !s.check || valid(s.check)) ? activity : undefined;
  const { a, b, c, xMin, xMax, step, curve, goalY } = activity;
  const intervals = (xMax - xMin) / step;
  if (!(step > 0 && xMin < xMax && intervals >= 1 && intervals <= 500)
    || [a, b, c, xMin, xMax].some(n => Math.abs(n) > 1000)) return;
  if ((curve === "exponential" || curve === "logarithmic") && (b <= 0 || b === 1)) return;
  if (curve === "logarithmic" && xMin <= 0) return;
  const y = (x: number) => graphValue(activity, x);
  if ([y(xMin), y(xMax)].some(n => !Number.isFinite(n) || Math.abs(n) > 1e7)) return;
  if (goalY !== null && !graphGoalSteps(activity).length) return { ...activity, goalY: null };
  return activity;
}
