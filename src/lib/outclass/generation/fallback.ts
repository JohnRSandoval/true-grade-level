import { exhibitFor } from "../study-exhibits";
import { skillCheckCompanions } from "../skill-check-companions";
import { skillCases } from "../skill-cases";
import { caseFeedback } from "../case-feedback";
import { skillPracticeSteps, starterPracticeSteps } from "../skill-practice-steps";
import type { OutclassSkillNode } from "../types";
import { balancedQuestion, lessonSchema, type Lesson, type LessonWidget, type Question } from "./schemas";
import { seededSandbox, seededVisual } from "./simulations";
import { formatTransferChoice } from "./transfer-choice";

export function bridgeConcept(source: OutclassSkillNode, target: OutclassSkillNode, stored?: string) {
  if (source.slug === "math-ratios" && target.slug === "arts-color-mixture") {
    return "Use ratios to predict how changing the proportion of each pigment changes the mixed color.";
  }
  return stored ?? `Apply “${source.title}” to the new skill, “${target.title}.”`;
}

function authoredQuestions(slug: string, mentalMathOnly?: boolean | null) {
  return [skillCheckCompanions[slug], ...(skillCases[slug] ?? [])].flatMap((probe, index) => {
    if (!probe || exhibitFor(slug, index - 1)) return [];
    const [prompt, answer, ...options] = probe;
    const correctIndex = prompt.length % 4;
    options.splice(correctIndex, 0, answer);
    return [{ prompt, options, correctIndex, mentalMathOnly, estimatedSeconds: 45,
      explanation: caseFeedback(slug, index - 1, answer),
      transferHook: starterPracticeSteps[slug]?.[0] ?? "Identify the details that matter." }];
  });
}

export function seededTransfer(
  slug: string, excludedPrompts: string[], questions: Question[], mentalMathOnly?: boolean | null,
) {
  const excluded = new Set(excludedPrompts.map(prompt => prompt.trim().toLowerCase()));
  const [companion, ...cases] = authoredQuestions(slug, mentalMathOnly);
  const question = [companion, ...questions, ...cases].find(item =>
    item && !excluded.has(item.prompt.toLowerCase()) && balancedQuestion(item));
  if (!question) return null;
  const steps = starterPracticeSteps[slug];
  return formatTransferChoice(question, steps ? [steps[0], steps[1]] : [
    "Apply the target skill to this example.", question.transferHook,
  ]);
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
  // A saved item's choices remain fixed. Prefer a clean, independently authored
  // alternative when building a new lesson from an older bank.
  if (!balancedQuestion(anchor)) anchor = authoredQuestions(source.slug, anchor.mentalMathOnly).find(balancedQuestion) ?? anchor;
  if (!balancedQuestion(practice)) {
    const authored = authoredQuestions(target.slug, practice.mentalMathOnly);
    practice = [...alternatives, ...authored.slice(1), ...authored.slice(0, 1)].find(balancedQuestion) ?? practice;
  }
  const steps = skillPracticeSteps(target);
  let widget: LessonWidget;

  switch (kind) {
    case "visual_bridge":
      widget = seededVisual(target, concept, steps[2]);
      break;
    case "code_sandbox":
      widget = seededSandbox(target);
      break;
    case "studio_critique":
      widget = {
        kind, title,
        instructions: "Critique this explanation. Add a concrete example and explain how you would apply the same idea to the new skill.",
        medium: target.subject_id === "arts" ? "visual_art" : "writing",
        sample: steps.join(". ") + ".",
        rubric: [
          { criterion: "Evidence", guidance: "Point to a detail that supports your interpretation." },
          { criterion: "Transfer", guidance: "Show how the familiar skill helps with the new example." },
        ],
      };
      break;
  }

  const first = formatTransferChoice(practice, [steps[0], steps[1]]);
  if (kind === "studio_critique") first.prompt += "\nChoose an answer and explain which details support it.";
  const second = kind === "studio_critique"
    ? {
        prompt: `Give a different example where you could use “${target.title}.” Explain how you would check your reasoning.`,
        hints: ["Name a situation with a clear decision or outcome.", practice.transferHook],
        expectedResponse: `Give a concrete example for “${title}.” Explain how to check it. ${steps[2]}.`,
      }
    : seededTransfer(target.slug, [anchor.prompt, practice.prompt], alternatives, practice.mentalMathOnly);
  if (!second) return null;
  return lessonSchema.safeParse({ anchor, bridge: { concept, widget }, transfer: [first, second] }).data ?? null;
}
