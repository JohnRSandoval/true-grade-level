import { z } from "zod";
import { outclassPath } from "./routing";

export type CheckQuestion = { prompt: string; options: readonly string[]; mentalMathOnly?: boolean };
export type WorkedSkillExample = { skill: string; prompt: string; answer: string; explanation: string };
export const checkResultSchema = z.object({ correctCount: z.number().int().min(0).max(2), xpAwarded: z.number().int().nonnegative().optional() });
export type CheckResult = z.infer<typeof checkResultSchema>;
const choice = z.number().int().min(0).max(3);
export const checkSubmissionSchema = z.object({
  day: z.iso.date(), answers: z.tuple([choice, choice]), selection: z.string().min(1).max(250).optional(),
});

export function skillCheckPath(nodeId: string, brandedHost: boolean, practiceStep?: number) {
  const check = outclassPath("/learn/check/" + nodeId, brandedHost);
  if (practiceStep === undefined) return check;
  return check + "?" + new URLSearchParams({
    mode: "practice",
    ...(practiceStep >= 0 && { step: String(practiceStep) }),
  });
}
