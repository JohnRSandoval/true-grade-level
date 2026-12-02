import { skillCheckCompanions } from "../skill-check-companions";
import type { OutclassSkillNode } from "../types";
import { isUsableGeneratedQuestion, lessonSchema, type Lesson, type LessonWidget, type Question } from "./schemas";
import { seededSandbox, seededVisual } from "./simulations";
import { formatTransferChoice } from "./transfer-choice";

export function bridgeConcept(source: OutclassSkillNode, target: OutclassSkillNode, stored?: string) {
  if (source.slug === "math-ratios" && target.slug === "arts-color-mixture") {
    return "Use ratios to predict how changing the proportion of each pigment changes the mixed color.";
  }
  return stored ?? `Apply “${source.title}” to the new skill, “${target.title}.”`;
}

export function seededTransfer(
  slug: string, excludedPrompts: string[], questions: Question[], mentalMathOnly?: boolean | null,
) {
  const excluded = new Set(excludedPrompts.map(prompt => prompt.trim().toLowerCase()));
  const companion = skillCheckCompanions[slug];
  if (companion && !excluded.has(companion[0].toLowerCase())) {
    const [prompt, answer, ...distractors] = companion;
    const correctIndex = prompt.length % 4;
    const options = [...distractors];
    options.splice(correctIndex, 0, answer);
    return formatTransferChoice({ prompt, options, correctIndex, mentalMathOnly }, [
      "Recall how you used the target skill in the bridge.",
      "Check which choice fits the details of this example.",
    ]);
  }
  const question = questions.find(item => !excluded.has(item.prompt.toLowerCase()) && isUsableGeneratedQuestion(item));
  return question ? formatTransferChoice(question, [
    "Apply the target skill to this example.", question.transferHook,
  ]) : null;
}

export function seededLesson(
  source: OutclassSkillNode,
  target: OutclassSkillNode,
  anchor: Question,
  practice: Question,
  concept: string,
  kind: LessonWidget["kind"],
  alternatives: Question[] = [],
): Lesson | null {
  const title = target.title;
  let widget: LessonWidget;

  switch (kind) {
    case "visual_bridge":
      widget = seededVisual(target, concept, practice.explanation);
      break;
    case "code_sandbox":
      widget = seededSandbox(target);
      break;
    case "studio_critique":
      widget = {
        kind, title,
        instructions: "Critique this explanation. Add a concrete example and explain how you would apply the same idea to the new skill.",
        medium: target.subject_id === "arts" ? "visual_art" : "writing",
        sample: practice.explanation,
        rubric: [
          { criterion: "Evidence", guidance: "Point to a detail that supports your interpretation." },
          { criterion: "Transfer", guidance: "Show how the familiar skill helps with the new example." },
        ],
      };
      break;
  }

  const hints = [`Recall this idea from ${source.title.toLowerCase()}: ${anchor.explanation}`, concept];
  const first = formatTransferChoice(practice, hints);
  const second = kind === "studio_critique"
    ? {
        prompt: `Give a different example where you could use “${target.title}.” Explain how you would check your reasoning.`,
        hints: ["Name a situation with a clear decision or outcome.", practice.transferHook],
        expectedResponse: `Connect your example to this principle: ${practice.explanation}`,
      }
    : seededTransfer(target.slug, [anchor.prompt, practice.prompt], alternatives, practice.mentalMathOnly);
  if (!second) return null;
  return lessonSchema.safeParse({ anchor, bridge: { concept, widget }, transfer: [first, second] }).data ?? null;
}
