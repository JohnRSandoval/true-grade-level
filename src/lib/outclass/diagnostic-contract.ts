import type { TopicGamePreview } from "./topic-games";
import type { StudyExhibit } from "./study-exhibits";
import { z } from "zod";
import { subjectIds } from "./generation/schemas";
import { durationSchema } from "./onboarding";
import type { SubjectEstimate, SubjectRecord } from "./adaptive";
import type { OutclassDiagnosticDuration, OutclassSubjectId } from "./types";

const sessionRevision = { sessionId: z.uuid(), revision: z.number().int().min(0) };

export const diagnosticActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), duration: durationSchema, subject: z.enum(subjectIds).optional() }),
  z.object({ action: z.literal("resume"), ...sessionRevision }),
  z.object({ action: z.literal("pause"), ...sessionRevision }),
  z.object({ action: z.literal("tick"), ...sessionRevision }),
  z.object({ action: z.literal("back"), ...sessionRevision }),
  z.object({
    action: z.literal("answer"), ...sessionRevision,
    itemId: z.uuid(), choice: z.number().int().min(0).max(3).nullable(),
  }),
]);

export type DiagnosticAction = z.infer<typeof diagnosticActionSchema>;

export const diagnosticUuidSchema = z.uuid();

export const diagnosticResponseSchema = z.object({
  item_id: z.uuid(),
  skill_node_id: z.uuid(),
  subject: z.enum(subjectIds),
  difficulty: z.number().min(-3).max(3),
  tier: z.enum(["elementary", "middle_school", "high_school", "college"]),
  itemGrade: z.number().min(0).max(18).optional(),
  choice: z.number().int().min(0).max(3).nullable(),
});

const estimateSchema = z.object({
  theta: z.number().min(-3).max(3),
  standard_error: z.number().positive(),
  grade_equivalent: z.number().min(0).max(18).nullable(),
  observed_count: z.number().int().min(0),
  answered_count: z.number().int().min(0),
  correct_count: z.number().int().min(0),
  grade_range: z.tuple([z.number().min(0).max(18), z.number().min(0).max(18)]).optional(),
  sampled_skills: z.number().int().min(0).optional(),
  sampled_strands: z.number().int().min(0).optional(),
  available_strands: z.number().int().min(0).optional(),
  confidence: z.enum(["preliminary", "developing", "supported"]).optional(),
});

export const diagnosticScoresSchema = z.record(z.enum(subjectIds), estimateSchema);

// A completed result can suggest one directly assessed skill per subject.
// Do not expose the stored assessment prompts or individual responses.
export type DiagnosticNextStep = {
  id: string;
  slug: string;
  title: string;
  subject: OutclassSubjectId;
  kind: "practice" | "check" | "challenge";
  graph: boolean;
  game?: TopicGamePreview;
};

export type DiagnosticView = {
  id: string;
  revision: number;
  duration: OutclassDiagnosticDuration;
  budget: SubjectRecord<number>;
  counts: SubjectRecord<number>;
  reportedGrade: number | null;
  elapsedMs: number;
  /** @deprecated Estimate only, retained for older native clients. */
  remainingMs: number;
  running: boolean;
  /** A non-null value indicates a suggested break. Resume is always available. */
  breakRemainingMs: number | null;
  completed: boolean;
  question: {
    id: string;
    subject: OutclassSubjectId;
    prompt: string;
    options: string[];
    rising: boolean;
    exhibit?: StudyExhibit;
    mentalMathOnly?: boolean;
  } | null;
  result: { scores: SubjectRecord<SubjectEstimate>; velocity: number; nextSteps?: DiagnosticNextStep[] } | null;
};
