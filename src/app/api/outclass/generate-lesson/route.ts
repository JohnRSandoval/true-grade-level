import { generationRoute } from "@/lib/outclass/generation/http";
import { lessonRequestSchema } from "@/lib/outclass/generation/schemas";
import { generateLesson } from "@/lib/outclass/generation/service";

export const maxDuration = 35;
export const POST = generationRoute(lessonRequestSchema, async (db, learner, request, provider) => ({
  ...await generateLesson(db, learner, request, provider),
  user_grade: request.user_grade,
}));
