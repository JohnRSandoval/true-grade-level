import { z } from "zod";
import { subjectIds } from "./generation/schemas";
import { MAX_OUTCLASS_GRADE, MIN_OUTCLASS_GRADE } from "./grades";
import type { OutclassProfile } from "./types";

export const schoolOptions = [
  { value: "elementary", title: "Elementary", detail: "Grades K–5", grades: [0, 1, 2, 3, 4, 5] },
  { value: "middle_school", title: "Middle school", detail: "Grades 6–8", grades: [6, 7, 8] },
  { value: "high_school", title: "High school", detail: "Grades 9–12", grades: [9, 10, 11, 12] },
  { value: "college", title: "College", detail: "Years 1–6", grades: [13, 14, 15, 16, 17, 18] },
  { value: "out_of_school", title: "Out of school", detail: "Self-taught or learning independently", grades: [] },
] as const;

export const goalOptions = [
  { value: "accelerate", title: "Accelerate past my grade", detail: "Find the skills I’m ready to tackle next." },
  { value: "fill_gaps", title: "Close hidden gaps", detail: "Find and strengthen the skills I missed." },
  { value: "career_skills", title: "Build real career or college skills", detail: "Build confidence for what comes after school." },
  { value: "curiosity", title: "Follow my curiosity", detail: "Explore what interests me across subjects." },
] as const;

export const durationOptions = [
  { value: 10, title: "Quick", detail: "A fast first look" },
  { value: 15, title: "Standard", detail: "Recommended first map" },
  { value: 30, title: "Deep Map", detail: "More detail across the six subjects" },
  { value: 60, title: "Full Spectrum", detail: "The most comprehensive baseline" },
] as const;

export const durationSchema = z.union([z.literal(10), z.literal(15), z.literal(30), z.literal(60)]);
export const subjectLabels = {
  reading: "Reading", writing: "Writing", math: "Math", science: "Science", engineering: "Engineering", arts: "Arts",
} as const;

const statusSchema = z.preprocess(
  value => value === "elementary_school" ? "elementary" : value,
  z.enum(["elementary", "middle_school", "high_school", "college", "out_of_school"]),
);
const gradeSchema = z.number().int().min(MIN_OUTCLASS_GRADE).max(MAX_OUTCLASS_GRADE);
const goalSchema = z.enum(["accelerate", "fill_gaps", "career_skills", "curiosity"]);
const ageSchema = z.enum(["under_13", "13_plus"]);
export const importSlugSchema = z.string().regex(/^[a-zA-Z0-9_-]{4,96}$/);
export const outclassDraftKey = "outclass.onboarding.draft";
export const subjectChoicesSchema = z.array(z.enum(subjectIds)).min(1).max(3)
  .refine(subjects => new Set(subjects).size === subjects.length);

export const onboardingDraftSchema = z.strictObject({
  schoolStatus: statusSchema.nullable(),
  currentGrade: gradeSchema.nullable(),
  age: ageSchema.nullable(),
  primaryGoal: goalSchema.nullable(),
  focusSubjects: z.array(z.enum(subjectIds)).max(3),
  duration: durationSchema,
  useImport: z.boolean(),
  step: z.number().int().min(1).max(4),
});

export const savedOnboardingSchema = z.strictObject({
  draft: onboardingDraftSchema,
  importSlug: importSlugSchema.nullable(),
  expiresAt: z.number(),
});

export const onboardingSchema = z.strictObject({
  schoolStatus: statusSchema,
  currentGrade: gradeSchema.nullable(),
  age: ageSchema.nullable(),
  primaryGoal: goalSchema,
  focusSubjects: subjectChoicesSchema,
  duration: durationSchema,
  importSlug: importSlugSchema.nullable(),
  guardianApproval: z.boolean(),
}).refine(({ schoolStatus, currentGrade, age, guardianApproval }) => {
  const grades: readonly number[] = schoolOptions.find(option => option.value === schoolStatus)!.grades;
  const validGrade = grades.length ? currentGrade !== null && grades.includes(currentGrade) : currentGrade === null;
  return validGrade && (needsGuardian(schoolStatus, null) || age !== null)
    && (!needsGuardian(schoolStatus, age) || guardianApproval);
});

export type OnboardingDraft = z.infer<typeof onboardingDraftSchema>;
export const emptyDraft: OnboardingDraft = {
  schoolStatus: null, currentGrade: null, age: null, primaryGoal: null, focusSubjects: [],
  duration: 15, useImport: false, step: 1,
};

export type OnboardingPreset = Partial<Pick<OnboardingDraft, "schoolStatus" | "primaryGoal" | "focusSubjects">>;

export const onboardingPersonaDefaults = {
  homeschool: { schoolStatus: "middle_school", primaryGoal: "fill_gaps" },
  gifted: { schoolStatus: "high_school", primaryGoal: "accelerate" },
  "self-taught": { schoolStatus: "out_of_school", primaryGoal: "career_skills" },
} satisfies Record<string, OnboardingPreset>;

export function readOnboardingPreset({
  ref, goal, focus,
}: { ref?: unknown; goal?: unknown; focus?: unknown }): OnboardingPreset {
  const persona = typeof ref === "string" && Object.hasOwn(onboardingPersonaDefaults, ref)
    ? onboardingPersonaDefaults[ref as keyof typeof onboardingPersonaDefaults] : undefined;
  return {
    schoolStatus: persona?.schoolStatus,
    primaryGoal: goalSchema.safeParse(goal).data ?? persona?.primaryGoal,
    focusSubjects: typeof focus === "string" ? subjectChoicesSchema.safeParse(focus.split(",")).data : undefined,
  };
}

export function withOnboardingPreset(draft: OnboardingDraft, preset: OnboardingPreset): OnboardingDraft {
  return {
    ...draft,
    schoolStatus: draft.schoolStatus ?? preset.schoolStatus ?? null,
    primaryGoal: draft.primaryGoal ?? preset.primaryGoal ?? null,
    focusSubjects: draft.focusSubjects.length ? draft.focusSubjects : preset.focusSubjects ?? [],
  };
}

export function needsGuardian(schoolStatus: OnboardingDraft["schoolStatus"], age: OnboardingDraft["age"]) {
  return schoolStatus === "elementary" || schoolStatus === "middle_school" || age === "under_13";
}

export type GuardianState = "none" | "pending" | "approved";
type GuardianProfile = Pick<OutclassProfile, "parent_email" | "guardian_verified_at" | "school_status">;

export function guardianProfileState(profile: GuardianProfile | null): GuardianState {
  if (profile?.guardian_verified_at && profile.parent_email) return "approved";
  return profile?.parent_email || (profile && needsGuardian(profile.school_status, null)) ? "pending" : "none";
}

export function canUseOutclassLearning(profile: GuardianProfile | null) {
  return !!profile?.school_status && guardianProfileState(profile) !== "pending";
}

export function readDuration(value: unknown) {
  const candidate = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  return durationSchema.safeParse(candidate).data;
}
