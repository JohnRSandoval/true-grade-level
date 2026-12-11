import type { DashboardNode, SubjectGrades } from "./dashboard";
import { skillMissions } from "./learning-plan";
import { foundationPath } from "./mastery-graph";
import { strandFor } from "./strands";
import { skillPracticeSteps } from "./skill-practice-steps";
import type { OutclassSubjectId } from "./types";

type Stage = "map" | "practice" | "example" | "result";

export function tutorStarters(stage: Stage, correct?: number, total?: number) {
  if (stage === "map") return ["Where should I start and why?", "Find a topic I haven’t tried", "Connect two of my subjects"];
  if (stage === "practice") return ["Give me one small hint", "Use a similar example with different details", "What should I draw or write down?"];
  if (stage === "example") return ["Explain this using a strength of mine", "Show me a real-world example", "Give me a challenge to try"];
  if (correct !== undefined && total !== undefined && correct < total)
    return ["Help me find my mistake", "What should I practice first?", "Let me try a similar problem"];
  return ["What should I try next?", "How do I check what I learned?", "Give me a harder example"];
}

export function tutorContext(nodes: DashboardNode[], skillId: string | null, stage: Stage, grades: SubjectGrades,
  focus: OutclassSubjectId[], grade: number | null, previousHints: number) {
  const missions = skillMissions(nodes, grades, focus, grade);
  const target = nodes.find(node => node.id === (skillId ?? missions[0]?.target.id));
  const foundation = target && foundationPath(nodes, target.id)[0];
  const prerequisites = nodes.filter(n => target?.prerequisite_ids.includes(n.id));
  const strengths = nodes.filter(n => n.status === "mastered" && n.id !== target?.id)
    .sort((a, b) => Number(prerequisites.includes(b)) - Number(prerequisites.includes(a))
      || Number(b.subject_id === target?.subject_id) - Number(a.subject_id === target?.subject_id)
      || b.masteryProbability - a.masteryProbability);
  const steps = target && skillPracticeSteps(target);
  const hint = Math.min(previousHints, 2);
  const describe = (n: DashboardNode) => ({ title: n.title, subject_id: n.subject_id });
  // Explicit allow-list: no account details, raw responses, IDs, prior prompts
  // or answer keys from the learner's record go to the provider.
  return {
    skill: target ? { ...describe(target), topic: strandFor(target.slug).title, evidence: target.status } : null,
    mastered_skills: strengths.slice(0, 4).map(describe),
    foundations: prerequisites.map(n => ({ ...describe(n), evidence: n.status })),
    blocking_gap: foundation?.title,
    suggested_activities: missions.map(m => ({ goal: m.kind, skill: m.target.title, subject: m.target.subject_id })),
    teaching_steps: steps,
    approach: stage === "map" ? "Recommend one next step using the learner's map. Explain the evidence behind it."
      : stage === "result" ? "Discuss the strategy and ask the learner to apply it to a new example."
      : stage === "example" ? "Model a small example, then let the learner try a change."
      : ["Ask what information matters before giving a hint.", "Offer a sketch or one concrete first step.",
        "Work through a different example and ask the learner to apply the same move."][hint],
  };
}

export function studyGuide(context: ReturnType<typeof tutorContext>, stage: Stage, previousHints: number) {
  const { skill, teaching_steps: steps, blocking_gap: gap } = context;
  if (!skill || !steps) return "Start with a short assessment, or choose a topic on your skill map and try a four-question check.";
  if (stage === "practice") {
    const prompt = ["Which part of the question helps you do that?", "What changes when you try that step?",
      "How could you check your reasoning a second way?"][Math.min(previousHints, 2)];
    return steps[Math.min(previousHints, 2)] + ". " + prompt;
  }
  if (gap) return "Start with “" + gap + "”. It supports “" + skill.title + "”. Try its practice steps, then return to this skill.";
  return "Try “" + skill.title + "”. " + steps.join(". ") + ". Can you explain why your approach works?";
}
