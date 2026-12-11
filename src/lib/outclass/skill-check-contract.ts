import { z } from "zod";
import type { StudyExhibit } from "./study-exhibits";
import { outclassPath } from "./routing";

export type CheckQuestion = { prompt: string; options: readonly string[]; mentalMathOnly?: boolean; exhibit?: StudyExhibit };
export type WorkedSkillExample = { skill: string; prompt: string; answer: string; explanation: string };
export const checkResultSchema = z.object({ correctCount: z.number().int().min(0).max(8), totalCount: z.number().int().min(1).max(8).default(2),
  misses: z.array(z.object({ prompt: z.string(), chosen: z.string(), answer: z.string() })).optional(), xpAwarded: z.number().int().nonnegative().optional() });
export type CheckResult = z.infer<typeof checkResultSchema>;
const choice = z.number().int().min(0).max(3);
export const checkSubmissionSchema = z.object({
  day: z.iso.date(), answers: z.array(choice).min(1).max(8), checkpoint: z.boolean().optional(), selection: z.string().min(1).max(750).optional(),
});

export function coverageCheckPath(nodeId: string, brandedHost: boolean) {
  return skillCheckPath(nodeId, brandedHost) + "?mode=map";
}

export function skillCheckPath(nodeId: string, brandedHost: boolean, practiceStep?: number) {
  const check = outclassPath("/learn/check/" + nodeId, brandedHost);
  if (practiceStep === undefined) return check;
  return check + "?" + new URLSearchParams({
    mode: "practice",
    ...(practiceStep >= 0 && { step: String(practiceStep) }),
  });
}
