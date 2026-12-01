import { generationRoute } from "@/lib/outclass/generation/http";
import { questionRequestSchema } from "@/lib/outclass/generation/schemas";
import { generateQuestion } from "@/lib/outclass/generation/service";

export const maxDuration = 35;
export const POST = generationRoute(questionRequestSchema, (db, _learner, request, provider) =>
  generateQuestion(db, request, provider));
