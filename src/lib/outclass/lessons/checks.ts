import type { LessonWidget } from "../generation/schemas";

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
