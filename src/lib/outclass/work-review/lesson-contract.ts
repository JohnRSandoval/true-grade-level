import { z } from "zod";

export const photoLesson = z.strictObject({
  title: z.string().trim().min(1).max(120),
  reading: z.string().trim().min(1).max(650),
  topics: z.array(z.string().trim().min(1).max(90)).min(1).max(5),
  skill_slug: z.string().max(90).nullable(),
  parts: z.array(z.strictObject({
    title: z.string().trim().min(1).max(110),
    explanation: z.string().trim().min(1).max(650),
    example: z.string().trim().min(1).max(650),
    prompt: z.string().trim().min(1).max(360),
    options: z.array(z.string().trim().min(1).max(180)).length(4),
    correctIndex: z.number().int().min(0).max(3),
    feedback: z.string().trim().min(1).max(480),
  })).min(2).max(4),
});

export type PhotoLesson = z.infer<typeof photoLesson>;
export const photoLessonResponse = z.strictObject({ lesson: photoLesson.nullable() });
