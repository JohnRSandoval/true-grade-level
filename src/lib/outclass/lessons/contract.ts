import { z } from "zod";
import { studyExhibitSchema, type StudyExhibit } from "../study-exhibits";
import type { LessonWidget } from "../generation/schemas";
import type { SandboxExercise } from "./sandbox";
import type { VisualPair } from "./checks";
import { parseNumberAnswer } from "./numbers";

const sandboxEvidenceSchema = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("fill"), expression: z.string().max(240) }),
  z.strictObject({ mode: z.literal("bug"), line: z.number().int().min(1).max(12), expression: z.string().max(240) }),
  z.strictObject({ mode: z.literal("trace"), predictions: z.array(z.string().max(20)).min(1).max(5) }),
]);

const coordinate = z.number().int().min(-8).max(8);
const vector = z.tuple([coordinate, coordinate]);

export const lessonSubmissionSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("matrix"), points: z.tuple([vector, vector]) }),
  z.strictObject({ kind: z.literal("choice"), index: z.number().int().min(0).max(3) }),
  z.strictObject({ kind: z.literal("number"), value: z.string().max(32).refine(value => !!parseNumberAnswer(value)) }),
  z.strictObject({
    kind: z.literal("visual"), mapping: z.array(z.number().int().min(0).max(4)).max(5),
    visited: z.array(z.number().int().min(0).max(4)).max(5),
  }),
  z.strictObject({ kind: z.literal("sandbox"), evidence: sandboxEvidenceSchema }),
  z.strictObject({ kind: z.literal("studio"), receiptId: z.uuid() }),
]);

export const lessonActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("start"), restart: z.boolean().optional() }),
  z.strictObject({
    action: z.literal("submit"), runId: z.uuid(), version: z.number().int().nonnegative(),
    submission: lessonSubmissionSchema,
  }),
]);

export type LessonSubmission = z.infer<typeof lessonSubmissionSchema>;
export type LessonAction = z.infer<typeof lessonActionSchema>;

export const runFeedbackSchema = z.strictObject({
  correct: z.boolean(),
  message: z.string().min(1).max(1200),
});

export type RunFeedback = z.infer<typeof runFeedbackSchema>;

export const guidedProbeSchema = z.object({
  title: z.string(), prompt: z.string(), options: z.array(z.string()).length(4), correctIndex: z.number().int().min(0).max(3),
  explanation: z.string(), exhibit: studyExhibitSchema.optional(), mentalMathOnly: z.boolean().optional(),
  hints: z.array(z.string()).max(3).optional(),
  role: z.enum(["warmup", "prediction", "foundation", "application", "challenge"]).optional(),
});
export type GuidedProbe = z.infer<typeof guidedProbeSchema>;

const labSchema = z.object({
  title: z.string(), concept: z.string(),
  checkpoints: z.array(z.object({ cue: z.string(), observation: z.string() })).min(2).max(5),
});
export type GuidedLab = z.infer<typeof labSchema>;

export const runStateSchema = z.object({
  guided: z.object({
    lead: z.array(guidedProbeSchema).max(4),
    apply: z.array(z.union([guidedProbeSchema, labSchema])).max(4),
    cursor: z.number().int().min(0).max(4),
    plan: z.object({
      warmup: guidedProbeSchema.optional(), foundation: guidedProbeSchema.optional(),
      variant: z.number().int().min(0).max(3).optional(),
      stretch: guidedProbeSchema.optional(),
      method: z.tuple([z.string(), z.string(), z.string()]),
    }).optional(),
    repair: labSchema.optional(),
  }).optional(),
  feedback: runFeedbackSchema.optional(),
  transfer_results: z.array(z.boolean()).max(2).default([]),
  mastery_prob: z.number().min(0).max(1).optional(),
  mastery_status: z.enum(["unmapped", "gap", "in_progress", "mastered"]).optional(),
});

export type RunState = z.infer<typeof runStateSchema>;

export type LessonChoice = { prompt: string; options: string[]; hints: string[]; mentalMathOnly?: boolean; exhibit?: StudyExhibit; numberUnit?: string };
type Studio = Extract<LessonWidget, { kind: "studio_critique" }>;

export type LessonStep =
  | { kind: "anchor"; choice: LessonChoice }
  | { kind: "visual_bridge"; concept: string; widget: Extract<LessonWidget, { kind: "visual_bridge" }>; pairs: VisualPair[]; puzzleOrder?: number[] }
  | { kind: "code_sandbox"; concept: string; title: string; exercise: SandboxExercise }
  | { kind: "studio_critique"; stage: 2 | 3 | 4; prompt: string; sample?: string; strengthHint: string; rubric: Studio["rubric"] }
  | { kind: "transfer"; choice: LessonChoice; index: number }
  | { kind: "complete"; mastery: number; mastered: boolean; transferResults: boolean[] };

export type LessonView = {
  runId: string;
  itemId?: string;
  version: number;
  stage: number;
  xp: number;
  activity?: { number: number; total: number; title: string };
  feedback?: RunFeedback;
  step: LessonStep;
};
