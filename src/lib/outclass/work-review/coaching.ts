import type { PhotoLesson } from "./lesson-contract";

export type PracticeAnswer = { first: number; final: number | null };
export type RecallOutcome = "independent" | "guided" | "missed";
export type RecallResults = Readonly<Partial<Record<number, RecallOutcome>>>;

// Keep original indices even when two generated parts share a title.
export function recallTargets(parts: PhotoLesson["parts"], answers: readonly PracticeAnswer[], recall: RecallResults = {}): number[] {
  const missed: number[] = [], pending: number[] = [], recovered: number[] = [], guided: number[] = [];
  parts.forEach(({ correctIndex }, index) => {
    const attempt = answers[index];
    if (attempt?.final == null) return;
    const latest = recall[index];
    if (latest === "independent") return;
    if (latest === "missed") missed.push(index);
    else if (latest === "guided") guided.push(index);
    else if (attempt.final !== correctIndex) pending.push(index);
    else if (attempt.first !== correctIndex) recovered.push(index);
  });
  return [...missed, ...pending, ...recovered, ...guided];
}

// Only send generated material and a compact description of learning outcomes.
// Keep the original page, Otto's reading, notes, answer keys and option text out of chat.
export function lessonCoaching(lesson: PhotoLesson, step: number, answers: readonly PracticeAnswer[], recall?: RecallResults) {
  const part = lesson.parts[step];
  if (part) {
    const answered = answers[step]?.final != null;
    return {
      stage: answered ? "example" as const : "practice" as const,
      title: part.title,
      material: [lesson.title, part.title, "Practice question", part.prompt, "Worked example", part.example].join("\n"),
      suggestions: answered ? [
        "Can I teach this idea back to you? Ask me one question and listen to my explanation.",
        "Show how this works in a different subject.",
        "Make a game with fresh problems like this.",
      ] : [
        "Give me one small hint without solving the question.",
        "Walk through a different example with me.",
        "What could I draw to make sense of this?",
      ],
    };
  }
  const firstPass: string[] = [], recovered: string[] = [], revisit: string[] = [];
  const independent: string[] = [], guided: string[] = [], missed: string[] = [];
  lesson.parts.forEach(({ title, correctIndex }, index) => {
    const attempt = answers[index];
    if (attempt?.first === correctIndex) firstPass.push(title);
    else if (attempt?.final === correctIndex) recovered.push(title);
    else if (attempt?.final != null) revisit.push(title);

    // Recall changes what to practice next, never the original score.
    if (attempt?.final == null) return;
    const latest = recall?.[index];
    if (latest === "independent") independent.push(title);
    else if (latest === "guided") guided.push(title);
    else if (latest === "missed") missed.push(title);
  });
  const hasRecall = independent.length + guided.length + missed.length > 0;
  const [next] = recallTargets(lesson.parts, answers, recall);
  const focus = lesson.parts[next]?.title;
  return {
    stage: "result" as const, title: lesson.title,
    correctCount: firstPass.length, totalCount: lesson.parts.length,
    material: [lesson.title, "First try results from ungraded practice.",
      firstPass.length && "Got on first try — " + firstPass.join(", "),
      recovered.length && "Got on retry — " + recovered.join(", "),
      revisit.length && (hasRecall ? "Missed in the original lesson — " : "Still practicing — ") + revisit.join(", "),
      hasRecall && "Latest recall results.",
      independent.length && "Solved independently — " + independent.join(", "),
      guided.length && "Solved with help — " + guided.join(", "),
      missed.length && "Still practicing — " + missed.join(", "),
    ].filter(Boolean).join("\n"),
    suggestions: [
      focus ? "Make a new practice game to help me with " + focus + "."
        : hasRecall ? "Make a harder game so I can build on my progress in a new situation."
        : "Make a harder game that uses these skills in new situations.",
      "Let me teach this back. Ask me to explain one step, then check my reasoning.",
      focus ? "Teach the parts I found tricky with different examples in a mini-lesson."
        : "Where could I use this outside school?",
    ],
  };
}

// Keep each explanation attached to its original question. Change the option
// order on replay without requesting another generation or resending a photo.
export function replayParts(parts: PhotoLesson["parts"], random = Math.random) {
  return parts.map(part => {
    const order = part.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order.every((id, i) => id === i)) order.push(order.shift()!);
    return { ...part, options: order.map(i => part.options[i]), correctIndex: order.indexOf(part.correctIndex) };
  });
}
