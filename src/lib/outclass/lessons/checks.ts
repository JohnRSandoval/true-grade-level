import type { Lesson, LessonWidget } from "../generation/schemas";

type Visual = Extract<LessonWidget, { kind: "visual_bridge" }>;
export type VisualPair = { id: number; cue: string; observation: string; value: number };

export function visualPairs(widget: Visual): VisualPair[] {
  const simulation = "visualType" in widget ? widget : null;
  return widget.checkpoints.toSorted((a, b) => a.value - b.value).map((point, id) => ({
    id,
    cue: simulation?.visualType === "evidence_board" ? simulation.labels[id]
      : simulation?.visualType === "pigment_mixer" ? point.value === 0 ? "100% " + simulation.pigments[0].label
        : point.value + "% " + simulation.pigments[1].label
      : widget.slider.label.toLowerCase() === "bridge step"
      ? id === 0 ? "Starting example" : id === widget.checkpoints.length - 1 ? "Target application" : "Connection " + id
      : widget.slider.label + " " + point.value,
    observation: point.observation,
    value: point.value,
  }));
}

export function passesAnalogy(widget: Visual, mapping: number[], visited: number[]): boolean {
  const pairs = visualPairs(widget);
  return mapping.length === pairs.length && pairs.every(pair => mapping[pair.id] === pair.id)
    && pairs.every(pair => visited.includes(pair.id));
}

type Transfer = { prompt: string; options: string[]; correctIndex: number; explanation: string };

function compareText(value: string) {
  return value.normalize("NFKC").trim().toLowerCase();
}

export function transferChoices(lesson: Lesson, index: number): Transfer {
  const current = lesson.transfer[index];
  const numbered = current.prompt.match(/^\s*[1-4]\.\s+.+$/gm) ?? [];
  const options = numbered.map(option => option.trim().slice(3).trim());
  const expected = compareText(current.expectedResponse);
  const correctIndex = options.findIndex(option => {
    const text = compareText(option);
    return expected === text || [".", ":", ";", "\n"].some(separator => expected.startsWith(text + separator));
  });

  if (options.length === 4 && correctIndex >= 0 && new Set(options.map(compareText)).size === 4) {
    return { prompt: current.prompt.replace(/^\s*[1-4]\.\s+.+$/gm, "").trim(), options, correctIndex, explanation: current.expectedResponse };
  }

  const wrong = [
    lesson.transfer[1 - index].expectedResponse,
    lesson.anchor.explanation,
    "Copy the starting example without checking whether it fits the new situation.",
    "Choose a result first and skip the evidence that could challenge it.",
  ].filter(option => compareText(option) !== expected);
  const distinct = [...new Map(wrong.map(option => [compareText(option), option])).values()].slice(0, 3);
  const turn = Array.from(current.prompt).reduce((sum, character) => sum + (character.codePointAt(0) ?? 0), 0)
    % (distinct.length + 1);
  distinct.splice(turn, 0, current.expectedResponse);
  return {
    prompt: current.prompt,
    options: distinct,
    correctIndex: turn,
    explanation: current.expectedResponse,
  };
}
