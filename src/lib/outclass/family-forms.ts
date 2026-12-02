import { z } from "zod";
import { dailyBridgeGoals } from "./daily-goal";
import { MAX_OUTCLASS_GRADE, MIN_OUTCLASS_GRADE } from "./grades";
import { goalOptions, subjectChoicesSchema } from "./onboarding";

export const guardianOnboardingDestination = "/onboarding?role=guardian";
export const maxManagedLearners = 3;
export const guardianPinSchema = z.string().regex(/^\d{4}$/);
export const childAvatarColors = ["mint", "lavender", "blue", "mango"] as const;

const managedLearnerSchema = z.object({
  childId: z.uuid().nullable(),
  draftId: z.uuid().nullable(),
  name: z.string().trim().min(1).max(48),
  avatar: z.enum(childAvatarColors),
  grade: z.number().int().min(MIN_OUTCLASS_GRADE).max(MAX_OUTCLASS_GRADE),
  goal: z.enum(goalOptions.map(option => option.value)),
  subjects: subjectChoicesSchema,
  dailyTarget: z.literal(dailyBridgeGoals),
  age: z.enum(["under_13", "13_plus"]),
}).refine(child => child.childId !== null || child.draftId !== null);

export function readManagedLearnerForm(form: FormData) {
  const grade = form.get("grade");
  const dailyTarget = form.get("dailyTarget");
  return managedLearnerSchema.safeParse({
    childId: form.get("childId") || null,
    draftId: form.get("draftId") || null,
    name: form.get("name"),
    avatar: form.get("avatar"),
    grade: typeof grade === "string" && /^\d{1,2}$/.test(grade) ? Number(grade) : null,
    goal: form.get("goal"),
    subjects: form.getAll("subjects"),
    dailyTarget: typeof dailyTarget === "string" ? Number(dailyTarget) : null,
    age: form.get("age"),
  }).data;
}
