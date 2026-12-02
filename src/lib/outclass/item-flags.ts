import { z } from "zod";

export const itemFlagNoteLimit = 240;

const contextFields = { itemId: z.uuid(), activityId: z.uuid() };
const targetSchema = z.discriminatedUnion("context", [
  z.strictObject({ context: z.literal("diagnostic"), ...contextFields }),
  z.strictObject({ context: z.literal("lesson"), ...contextFields, stage: z.number().int().min(1).max(4) }),
  z.strictObject({ context: z.literal("retention"), ...contextFields }),
]);

const reasonSchema = z.enum(["wrong_answer", "ambiguous", "wrong_grade_level", "broken_widget", "other"]);

export const itemFlagRequestSchema = z.strictObject({
  target: targetSchema,
  reason: reasonSchema,
  note: z.string().max(itemFlagNoteLimit).regex(/^[^\r\n]*$/).trim().optional(),
});

export type ItemFlagTarget = z.infer<typeof targetSchema>;
export type ItemFlagReason = z.infer<typeof reasonSchema>;

export const itemFlagReasons: Record<ItemFlagReason, string> = {
  wrong_answer: "Wrong answer",
  ambiguous: "Unclear question",
  wrong_grade_level: "Wrong grade level",
  broken_widget: "Broken widget",
  other: "Other",
};
