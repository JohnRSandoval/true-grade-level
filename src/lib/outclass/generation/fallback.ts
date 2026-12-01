import type { OutclassSkillNode } from "../types";
import { lessonSchema, type Lesson, type LessonWidget, type Question } from "./schemas";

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
      widget = {
        kind, title,
        instructions: "Move the slider from the familiar example to the new skill. Explain the connection at each stop.",
        slider: { label: "Bridge step", min: 1, max: 3, step: 1, initial: 1 },
        checkpoints: [
          { value: 1, observation: anchor.explanation },
          { value: 2, observation: concept },
          { value: 3, observation: practice.explanation },
        ],
      };
      break;
    case "code_sandbox": {
      const unsupported = (practice.correctIndex + 1) % practice.options.length;
      widget = {
        kind, title,
        instructions: "Use the practice question below to choose the supported answer. Complete the function so it recognizes that answer's number.",
        language: "javascript",
        starterCode: "function classifyChoice(choice) {\n  // Return 'supported' or 'try again'. Choices are numbered 1 through 4.\n  return 'try again';\n}",
        testCases: [
          { input: String(practice.correctIndex + 1), expectedOutput: "supported" },
          { input: String(unsupported + 1), expectedOutput: "try again" },
        ],
      };
      break;
    }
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
      },
      {
        prompt: `Give a different example where you could use “${target.title}.” Explain how you would check your reasoning.`,
        hints: ["Name a situation with a clear decision or outcome.", practice.transferHook],
        expectedResponse: `Connect your example to this principle: ${practice.explanation}`,
      },
    ],
  });
}
