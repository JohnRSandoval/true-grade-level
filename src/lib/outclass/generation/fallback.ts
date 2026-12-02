import type { OutclassSkillNode } from "../types";
import { lessonSchema, type Lesson, type LessonWidget, type Question } from "./schemas";
import { seededSandbox, seededVisual } from "./simulations";

export function bridgeConcept(source: OutclassSkillNode, target: OutclassSkillNode, stored?: string) {
  if (source.slug === "math-ratios" && target.slug === "arts-color-mixture") {
    return "Use ratios to predict how changing the proportion of each pigment changes the mixed color.";
  }
  return stored ?? `Apply “${source.title}” to the new skill, “${target.title}.”`;
}

export function seededLesson(
  source: OutclassSkillNode,
  target: OutclassSkillNode,
  anchor: Question,
  practice: Question,
  concept: string,
  kind: LessonWidget["kind"],
): Lesson {
  const title = target.title;
  const answer = practice.options[practice.correctIndex];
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

  const options = practice.options.map((option, index) => `${index + 1}. ${option}`).join("\n");
  return lessonSchema.parse({
    anchor,
    bridge: { concept, widget },
    transfer: [
      {
        prompt: `${practice.prompt}\n${options}`,
        hints: [`Recall this idea from ${source.title.toLowerCase()}: ${anchor.explanation}`, concept],
        expectedResponse: `${answer}. ${practice.explanation}`,
        ...(practice.mentalMathOnly === true && { mentalMathOnly: true }),
      },
      {
        prompt: `Give a different example where you could use “${target.title}.” Explain how you would check your reasoning.`,
        hints: ["Name a situation with a clear decision or outcome.", practice.transferHook],
        expectedResponse: `Connect your example to this principle: ${practice.explanation}`,
      },
    ],
  });
}
