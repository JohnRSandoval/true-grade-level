import { z } from "zod";

export const maxPhotoBytes = 2 * 1024 * 1024;
export const jpegPrefix = "data:image/jpeg;base64,";
export const workReviewRequest = z.strictObject({
  mode: z.enum(["review", "lesson"]).optional(),
  image: z.string().startsWith(jpegPrefix + "/9j/").max(jpegPrefix.length + Math.ceil(maxPhotoBytes / 3) * 4),
  question: z.string().trim().max(1200).optional(),
  skill_node_id: z.uuid().optional(),
  consent: z.literal(true),
});

export const workReviewResult = z.strictObject({
  status: z.enum(["needs_clarity", "first_error", "on_track", "complete"]),
  steps: z.array(z.strictObject({
    work: z.string().trim().min(1).max(300),
    verdict: z.enum(["correct", "first_error", "unclear", "not_checked"]),
    feedback: z.string().trim().min(1).max(380),
  })).max(8),
  strength: z.string().max(320),
  next_step: z.string().trim().min(1).max(420),
  question: z.string().trim().min(1).max(280),
});

export type WorkReviewResult = z.infer<typeof workReviewResult>;
