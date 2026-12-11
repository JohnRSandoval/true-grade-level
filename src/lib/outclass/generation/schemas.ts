import { choiceQuality } from "../choice-quality";
import { z } from "zod";
import { MAX_OUTCLASS_GRADE, MIN_OUTCLASS_GRADE } from "../grades";
import { isRunnableSandbox } from "../lessons/sandbox";
import { hasCorrectLinearSystemOption } from "./linear-system-answer";
import { readTransferChoice } from "./transfer-choice";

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
  mentalMathOnly: z.boolean().nullable().optional(),
};

export const publicQuestionSchema = z.strictObject(questionFields);
export const questionSchema = z.strictObject({
  ...questionFields,
  correctIndex: z.number().int().min(0).max(3),
  explanation: copy,
});

export const questionBatchSchema = z.strictObject({ items: z.array(questionSchema).min(1).max(3) });

const widgetHeader = { title: short, instructions: copy };

const visualFields = {
  ...widgetHeader,
  kind: z.literal("visual_bridge"),
  slider: z.strictObject({ label: short, min: z.number(), max: z.number(), step: z.number().positive(), initial: z.number() }),
  checkpoints: z.array(z.strictObject({ value: z.number(), observation: copy })).min(2).max(5),
};
const pigment = z.strictObject({
  label: z.string().trim().min(1).max(22),
  hex: z.string().regex(/^#[\da-f]{6}$/i),
});
export const interactiveVisualSchema = z.discriminatedUnion("visualType", [
  z.strictObject({ ...visualFields, visualType: z.literal("pigment_mixer"), pigments: z.array(pigment).length(2) }),
  z.strictObject({
    ...visualFields, visualType: z.literal("coordinate_plot"),
    model: z.enum(["slope", "vertex", "area"]), fixed: z.number().min(-4).max(4), target: z.number().min(-6).max(6),
  }),
  z.strictObject({
    ...visualFields, visualType: z.literal("system_flow"),
    model: z.enum(["wave", "force", "throughput"]), fixed: z.number().positive().max(12), target: z.number().positive().max(100),
  }),
  z.strictObject({
    ...visualFields, visualType: z.literal("evidence_board"),
    labels: z.array(z.string().trim().min(1).max(34)).min(2).max(5),
  }),
]);
export const visualBridgeSchema = z.union([interactiveVisualSchema, z.strictObject(visualFields)]);

const legacySandboxSchema = z.strictObject({
  ...widgetHeader,
  kind: z.literal("code_sandbox"),
  language: z.enum(["javascript", "python", "pseudocode"]),
  starterCode: copy,
  testCases: z.array(z.strictObject({ input: short, expectedOutput: short })).min(1).max(4),
});
const sandboxValue = z.union([z.number().min(-1_000_000).max(1_000_000), z.boolean()]);
const sandboxName = z.string().min(3).max(24).regex(/^[a-z][A-Za-z0-9]*$/)
  .refine(name => !/^(?:input|trigger|matches|supported|result|true|false|return|const|class|let|var|case\d*|result\d+)$/i.test(name));
const expression = z.string().trim().min(1).max(240);
export const domainSandboxSchema = z.strictObject({
  ...widgetHeader,
  kind: z.literal("code_sandbox"),
  language: z.literal("javascript"),
  scenario: copy,
  variables: z.array(sandboxName).min(1).max(4),
  resultName: sandboxName,
  solutionExpression: expression,
  buggyExpression: expression,
  hints: z.array(copy).length(2),
  testCases: z.array(z.strictObject({
    label: z.string().trim().min(1).max(54),
    values: z.array(sandboxValue).min(1).max(4),
    expectedOutput: sandboxValue,
  })).min(3).max(5),
});
export const codeSandboxSchema = z.union([domainSandboxSchema, legacySandboxSchema]);

export const studioCritiqueSchema = z.strictObject({
  ...widgetHeader,
  kind: z.literal("studio_critique"),
  medium: z.enum(["writing", "visual_art"]),
  sample: copy,
  rubric: z.array(z.strictObject({ criterion: short, guidance: copy })).min(2).max(4),
});

const bridgeWidget = z.union([visualBridgeSchema, codeSandboxSchema, studioCritiqueSchema]);

export const transferChallengeSchema = z.strictObject({
  prompt: copy,
  hints: z.array(copy).length(2),
  expectedResponse: copy,
  mentalMathOnly: z.boolean().nullable().optional(),
});

function lessonSchemaWith<Widget extends z.ZodType>(widget: Widget) {
  return z.strictObject({
    anchor: questionSchema,
    bridge: z.strictObject({ concept: copy, widget }),
    transfer: z.array(transferChallengeSchema).length(2),
  });
}

export const lessonSchema = lessonSchemaWith(bridgeWidget);
const lessonsByWidget = {
  visual_bridge: lessonSchemaWith(interactiveVisualSchema),
  code_sandbox: lessonSchemaWith(domainSandboxSchema),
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

export function isUsableGeneratedQuestion(item: Question): boolean {
  return isUsableQuestion(item) && hasCorrectLinearSystemOption(item);
}

// Keep earlier in-flight items readable even when the editorial bar changes.
export function balancedQuestion(item: Question) {
  return isUsableGeneratedQuestion(item) && choiceQuality(item.options, item.correctIndex) >= 0.5;
}

export function balancedLesson(lesson: Lesson) {
  if (!balancedQuestion(lesson.anchor)) return false;
  return lesson.bridge.widget.kind === "studio_critique" || lesson.transfer.every(challenge => {
    const choice = readTransferChoice(challenge);
    return choice && choiceQuality(choice.options, choice.correctIndex) >= 0.5;
  });
}

export function isUsableLesson(lesson: Lesson, kind: LessonWidget["kind"]): boolean {
  if (!isUsableGeneratedQuestion(lesson.anchor) || lesson.bridge.widget.kind !== kind) return false;
  const [first, second] = lesson.transfer;
  const { widget } = lesson.bridge;
  if (widget.kind === "studio_critique") return first.prompt.toLowerCase() !== second.prompt.toLowerCase();
  const firstChoice = readTransferChoice(first);
  const secondChoice = readTransferChoice(second);
  if (!firstChoice || !secondChoice || firstChoice.prompt.toLowerCase() === secondChoice.prompt.toLowerCase()) return false;
  if (widget.kind === "code_sandbox") return "variables" in widget && isRunnableSandbox(widget);
  if (!("visualType" in widget)) return false;
  const { slider, checkpoints } = widget;
  const visualCopy = [widget.instructions, ...checkpoints.map(point => point.observation)].join("\n").toLowerCase();
  if ([lesson.anchor.prompt, lesson.anchor.explanation]
    .some(text => text.length >= 24 && visualCopy.includes(text.toLowerCase()))) return false;
  const onSlider = (value: number) => {
    const steps = (value - slider.min) / slider.step;
    return value >= slider.min && value <= slider.max && Math.abs(steps - Math.round(steps)) < 1e-8;
  };
  if (slider.min >= slider.max || !onSlider(slider.max) || !onSlider(slider.initial)
    || !checkpoints.every(({ value }) => onSlider(value))
    || new Set(checkpoints.map(({ value }) => value)).size !== checkpoints.length) return false;

  switch (widget.visualType) {
    case "pigment_mixer":
      return slider.min >= 0 && slider.max <= 100
        && widget.pigments[0].hex.toLowerCase() !== widget.pigments[1].hex.toLowerCase();
    case "coordinate_plot":
      return slider.min >= (widget.model === "area" ? 0 : -6) && slider.max <= 6 && onSlider(widget.target)
        && (widget.model !== "area" || widget.fixed > 0);
    case "system_flow":
      return slider.min >= 0 && slider.max <= (widget.model === "wave" ? 8 : 100) && onSlider(widget.target);
    case "evidence_board":
      return widget.labels.length === checkpoints.length;
  }
}
