import { z } from "zod";

export const STUDIO_MIN_CHARS = 8;
export const STUDIO_MAX_CHARS = 1600;

export const studioStageSchema = z.union([z.literal(2), z.literal(3), z.literal(4)]);
export type StudioStage = z.infer<typeof studioStageSchema>;

export const studioRequestSchema = z.strictObject({
  lesson_id: z.uuid(),
  stage: studioStageSchema,
  response: z.string().trim().min(STUDIO_MIN_CHARS).max(STUDIO_MAX_CHARS),
});

export type StudioRequest = z.infer<typeof studioRequestSchema>;

export type StudioCriterion = { criterion: string; guidance: string };

const defaultCriteria: StudioCriterion[] = [
  { criterion: "Evidence", guidance: "Use a specific detail from the task or your example." },
  { criterion: "Reasoning", guidance: "Explain why the detail supports your answer." },
  { criterion: "Application", guidance: "Show how the skill applies in the task." },
];

export function studioCriteria(rubric: readonly StudioCriterion[] = []): StudioCriterion[] {
  const unique = new Map<string, StudioCriterion>();
  for (const entry of [...rubric, ...defaultCriteria]) {
    const key = entry.criterion.trim().toLowerCase();
    if (key && !unique.has(key)) unique.set(key, entry);
    if (unique.size === 3) break;
  }
  return [...unique.values()];
}

const score = z.int().min(0).max(3);

export const studioModelGradeSchema = z.strictObject({
  rubricScores: z.array(score).length(3),
  whatWorked: z.strictObject({
    quote: z.string().min(1).max(160),
    note: z.string().min(1).max(280),
  }),
  oneFix: z.string().min(1).max(360),
  revisedExample: z.string().min(1).max(500).nullable(),
});

export const studioFeedbackSchema = studioModelGradeSchema.extend({
  passed: z.boolean(),
  receiptId: z.uuid().nullable(),
  grader: z.enum(["ai", "local"]),
});

export type StudioFeedback = z.infer<typeof studioFeedbackSchema>;
