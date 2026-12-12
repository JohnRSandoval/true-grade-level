import { z } from "zod";
import { maxLessonPhotos } from "./contract";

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

const pages = z.array(z.number().int().min(1).max(maxLessonPhotos)).max(maxLessonPhotos);
const group = z.strictObject({
  subject: z.string().trim().min(1).max(64),
  pages: pages.min(1),
  lesson: photoLesson,
});
export const photoLessonSetResponse = z.strictObject({
  lessons: z.array(group).max(maxLessonPhotos),
  unreadablePages: pages,
});

// Only the server can attach links to verified catalog records.
export type PhotoLessonGroup = z.infer<typeof group> & {
  matchedSkill?: { id: string; slug: string; title: string };
};
export type PhotoLessonSet = { lessons: PhotoLessonGroup[]; unreadablePages: number[] };
