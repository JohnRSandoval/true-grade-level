import { z } from "zod";
import { MAX_OUTCLASS_GRADE, MIN_OUTCLASS_GRADE } from "../grades";

export const subjectIds = ["reading", "writing", "math", "science", "engineering", "arts"] as const;
export const widgetTypes = ["visual_bridge", "code_sandbox", "studio_critique"] as const;
const nodeId = z.uuid();
const short = z.string().trim().min(1).max(160);
const copy = z.string().trim().min(1).max(1200);

export const questionRequestSchema = z.strictObject({
  subject_id: z.enum(subjectIds),
  skill_node_id: nodeId,
  target_difficulty: z.number().min(-3).max(3),
  exclude_item_ids: z.array(nodeId).max(120).default([]),
});

export const lessonRequestSchema = z.strictObject({
  source_strength_node_id: nodeId,
  target_gap_node_id: nodeId,
  user_grade: z.number().int().min(MIN_OUTCLASS_GRADE).max(MAX_OUTCLASS_GRADE).nullable(),
  preferred_widget: z.enum(widgetTypes),
});

const questionFields = {
  prompt: copy,
  options: z.array(short).length(4),
  transferHook: copy,
  estimatedSeconds: z.number().int().min(10).max(150),
};

export const publicQuestionSchema = z.strictObject(questionFields);
export const questionSchema = z.strictObject({
  ...questionFields,
  correctIndex: z.number().int().min(0).max(3),
  explanation: copy,
});

export const questionBatchSchema = z.strictObject({ items: z.array(questionSchema).min(1).max(3) });

const widgetHeader = { title: short, instructions: copy };

export const visualBridgeSchema = z.strictObject({
  ...widgetHeader,
  kind: z.literal("visual_bridge"),
  slider: z.strictObject({ label: short, min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() }),
  checkpoints: z.array(z.strictObject({ value: z.number(), observation: copy })).min(2).max(5),
});

export const codeSandboxSchema = z.strictObject({
  ...widgetHeader,
  kind: z.literal("code_sandbox"),
  language: z.enum(["javascript", "python", "pseudocode"]),
  starterCode: copy,
  testCases: z.array(z.strictObject({ input: short, expectedOutput: short })).min(1).max(4),
});

export const studioCritiqueSchema = z.strictObject({
  ...widgetHeader,
  kind: z.literal("studio_critique"),
  medium: z.enum(["writing", "visual_art"]),
  sample: copy,
  rubric: z.array(z.strictObject({ criterion: short, guidance: copy })).min(2).max(4),
});

const bridgeWidget = z.discriminatedUnion("kind", [visualBridgeSchema, codeSandboxSchema, studioCritiqueSchema]);

export const transferChallengeSchema = z.strictObject({
  prompt: copy,
  hints: z.array(copy).length(2),
  expectedResponse: copy,
});

function lessonSchemaWith<Widget extends z.ZodType>(widget: Widget) {
  return z.strictObject({
    anchor: questionSchema,
    bridge: z.strictObject({ concept: copy, widget }),
    transfer: z.array(transferChallengeSchema).length(2),
  });
}

const sandboxTestValue = z.union([z.number(), z.boolean()]);
export const generatedCodeLessonSchema = lessonSchemaWith(z.strictObject({
  ...widgetHeader,
  kind: z.literal("code_sandbox"),
  language: z.literal("javascript"),
  starterCode: z.literal("result = ___"),
  testCases: z.array(z.strictObject({ input: sandboxTestValue, expectedOutput: sandboxTestValue })).min(3).max(4),
}));

export function normalizeGeneratedCodeLesson(value: z.infer<typeof generatedCodeLessonSchema>): Lesson {
  const { widget } = value.bridge;
  return {
    ...value,
    bridge: { ...value.bridge, widget: {
      ...widget,
      testCases: widget.testCases.map(test => ({
        input: String(test.input), expectedOutput: String(test.expectedOutput),
      })),
    } },
  };
}

export const lessonSchema = lessonSchemaWith(bridgeWidget);
const lessonsByWidget = {
  visual_bridge: lessonSchemaWith(visualBridgeSchema),
  code_sandbox: lessonSchemaWith(codeSandboxSchema),
  studio_critique: lessonSchemaWith(studioCritiqueSchema),
};

export type Question = z.infer<typeof questionSchema>;
export type Lesson = z.infer<typeof lessonSchema>;
export type LessonWidget = z.infer<typeof bridgeWidget>;
export type QuestionRequest = z.infer<typeof questionRequestSchema>;
export type LessonRequest = z.infer<typeof lessonRequestSchema>;

export function lessonSchemaForWidget(kind: LessonWidget["kind"]): z.ZodType<Lesson> {
  return lessonsByWidget[kind];
}

export function isUsableQuestion(item: Question): boolean {
  return new Set(item.options.map(option => option.toLowerCase())).size === 4;
}

function sandboxScalar(value: string) {
  const normalized = value.toLowerCase();
  return normalized === "true" || normalized === "false" ? normalized : Number(value);
}

export function isUsableLesson(lesson: Lesson, kind: LessonWidget["kind"]): boolean {
  if (!isUsableQuestion(lesson.anchor) || lesson.bridge.widget.kind !== kind) return false;
  const [first, second] = lesson.transfer;
  if (first.prompt.toLowerCase() === second.prompt.toLowerCase()) return false;
  if (lesson.bridge.widget.kind === "code_sandbox") {
    const { starterCode, testCases } = lesson.bridge.widget;
    const scalar = /^(?:true|false|-?\d{1,6}(?:\.\d{1,3})?)$/i;
    return starterCode.split("\n")[0].trim() === "result = ___"
      && testCases.length >= 3
      && testCases.every(test => scalar.test(test.input) && scalar.test(test.expectedOutput))
      && new Set(testCases.map(test => sandboxScalar(test.input))).size === testCases.length
      && new Set(testCases.map(test => sandboxScalar(test.expectedOutput))).size >= 2;
  }
  if (lesson.bridge.widget.kind !== "visual_bridge") return true;
  const { slider, checkpoints } = lesson.bridge.widget;
  return slider.min < slider.max && slider.step <= slider.max - slider.min
    && slider.initial >= slider.min && slider.initial <= slider.max
    && checkpoints.every(({ value }) => value >= slider.min && value <= slider.max)
    && new Set(checkpoints.map(({ value }) => value)).size === checkpoints.length;
}
