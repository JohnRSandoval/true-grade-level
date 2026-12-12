import { z } from "zod";
import { subjectIds } from "@/lib/outclass/generation/schemas";
import { MAX_OUTCLASS_GRADE, MIN_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { LEGACY_RESULT_SLUG } from "@/lib/pilot-types";

export const SPRINT_SHARE_TOKEN = /^sprint_[A-Za-z0-9_-]{32}$/;
const sharedCheck = /^(?:sprint_[A-Za-z0-9_-]{32}|share_[A-Za-z0-9_-]{32}|demo-(?:maya|dev))$/;
const challengeToken = z.string().refine(token => sharedCheck.test(token) || LEGACY_RESULT_SLUG.test(token));
export const sprintIdSchema = z.uuidv4();
const id = z.uuid();
const grade = z.number().min(MIN_OUTCLASS_GRADE).max(MAX_OUTCLASS_GRADE);
const startingGrade = grade.int();
const revision = z.number().int().nonnegative();
const subject = z.enum(subjectIds);
const tier = z.enum(["elementary", "middle_school", "high_school", "college"]);
const choice = z.number().int().min(0).max(3).nullable();
const timestamp = z.iso.datetime({ offset: true });
const options = z.array(z.string().min(1)).length(4);
const itemContent = {
  prompt: z.string().min(1),
  options,
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
  skillTitle: z.string().min(1),
  mentalMathOnly: z.boolean(),
};

const sprintQuestionSchema = z.object({
  ...itemContent,
  id,
  skillNodeId: id,
  subject,
  difficulty: z.number().min(-3).max(3),
  tier,
  grade,
});

const answerSchema = z.object({
  ...itemContent,
  item_id: id,
  skill_node_id: id,
  subject,
  difficulty: z.number().min(-3).max(3),
  tier,
  itemGrade: grade,
  choice,
  correct: z.boolean().nullable(),
  responseMs: revision,
});

const subjectSummary = z.object({
  title: z.string().min(1),
  score: z.number().min(0).max(100).nullable(),
  grade: grade.nullable(),
});
const mapFields = {
  schema_version: z.literal(2),
  subjects: z.record(z.string(), subjectSummary),
  sampled: revision,
  signal: z.string().nullable(),
};

export const sprintPublicMapSchema = z.object({ ...mapFields, token: z.string().regex(SPRINT_SHARE_TOKEN) });
const sprintResultSchema = z.object({
  ...mapFields,
  responses: z.array(answerSchema).max(18),
  missedCount: revision,
  correctCount: revision,
  durationSeconds: revision,
  grade: startingGrade,
}).transform(result => ({
  ...result,
  // Older sprints counted skips as mistakes. Normalize without rewriting history.
  missedCount: result.responses.filter(answer => answer.correct === false).length,
}));

const sprintStateSchema = z.object({
  grade: startingGrade,
  challengeToken: challengeToken.nullable(),
  subjects: z.array(z.object({ id: subject, title: z.string().min(1) })).min(1).max(6),
  question: sprintQuestionSchema.nullable(),
  responses: z.array(answerSchema).max(18),
  extraQuestions: z.number().int().min(0).max(6).nullable(),
});

export const sprintAttemptSchema = z.object({
  id: sprintIdSchema,
  owner_hash: z.string().regex(/^[0-9a-f]{64}$/),
  schema_version: z.literal(2),
  created_at: timestamp,
  updated_at: timestamp,
  completed_at: timestamp.nullable(),
  version: revision,
  state: sprintStateSchema,
  result_json: sprintResultSchema.nullable(),
  share_token: z.string().regex(SPRINT_SHARE_TOKEN).nullable(),
  public_snapshot: sprintPublicMapSchema.nullable(),
});

export const sprintCommandSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("start"), grade: startingGrade, challengeToken: challengeToken.nullable() }),
  z.strictObject({ action: z.literal("read"), attemptId: sprintIdSchema }),
  z.strictObject({ action: z.literal("answer"), attemptId: sprintIdSchema, revision, questionId: id, choice }),
  z.strictObject({ action: z.literal("back"), attemptId: sprintIdSchema, revision }),
  z.strictObject({ action: z.literal("finish"), attemptId: sprintIdSchema, revision }),
  z.strictObject({ action: z.literal("share"), attemptId: sprintIdSchema }),
]);

export type SprintQuestion = z.infer<typeof sprintQuestionSchema>;
export type SprintAnswer = z.infer<typeof answerSchema>;
export type SprintPublicMap = z.infer<typeof sprintPublicMapSchema>;
export type SprintResult = z.infer<typeof sprintResultSchema>;
export type SprintAttempt = z.infer<typeof sprintAttemptSchema>;
export type SprintState = z.infer<typeof sprintStateSchema>;
export type SprintCommand = z.infer<typeof sprintCommandSchema>;
export type SprintProgress = {
  id: string;
  revision: number;
  question: Pick<SprintQuestion, "id" | "prompt" | "options" | "mentalMathOnly"> & { subjectTitle: string } | null;
  completed: boolean;
  sampled: number;
  total: number;
  canFinish: boolean;
  elapsedSeconds: number;
};
