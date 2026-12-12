import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seededVisual } from "@/lib/outclass/generation/simulations";
import { passesAnalogy, visualPairs } from "@/lib/outclass/lessons/checks";
import type { LessonStep } from "@/lib/outclass/lessons/contract";
import type { OutclassSkillNode } from "@/lib/outclass/types";
import { checkpointFor, VisualBridge } from "./VisualBridge";

type Step = Extract<LessonStep, { kind: "visual_bridge" }>;
const generic = "Apply “Add whole numbers” to the new skill, “Subtract within twenty.”";
const method = ["Count the starting set", "Slide away the pieces that leave", "Add the pieces back to check your count"];

function activity(slug: string, concept = generic): Step {
  const widget = seededVisual({ slug, title: "Test target" } as OutclassSkillNode, concept, method[2]);
  return { kind: "visual_bridge", concept, widget, pairs: visualPairs(widget) };
}

function render(step: Step, steps?: string[]) {
  return renderToStaticMarkup(<VisualBridge step={step} busy={false} showTitle={false} method={steps} onPass={vi.fn()} />);
}

beforeEach(() => vi.stubGlobal("React", React));
afterEach(() => vi.unstubAllGlobals());

describe("guided bridge checkpoints", () => {
  it("replaces an abstract evidence board with a single concrete question and no disabled Continue", () => {
    const step = activity("math-subtraction");
    const html = render(step, method);
    expect(html).toContain("Checkpoint 1 of 2");
    expect(html).toContain("What should you do first?");
    for (const text of method) expect(html).toContain(text);
    expect(html).not.toMatch(/type="range"|Evidence step|Skill connection|Match the observations|Continue|Apply “/);
    expect(render(step)).not.toContain("Apply “");
  });

  it("reuses actual checkpoint IDs and never promotes a distractor to a valid match", () => {
    const step = activity("math-subtraction");
    const first = checkpointFor(step, 0, method);
    const second = checkpointFor(step, 1, method);
    expect(first.options.find(a => a.id === 0)?.text).toBe(method[0]);
    expect(second.options.find(a => a.id === 1)?.text).toBe(method[2]);
    expect(second.question).toContain("finishes");
    const ids = [first.options.find(o => o.text === method[0])!.id, second.options.find(o => o.text === method[2])!.id];
    expect(passesAnalogy(step.widget, ids, [0])).toBe(false);
    expect(passesAnalogy(step.widget, ids, [0, 1])).toBe(true);
    expect(passesAnalogy(step.widget, [0, second.options.find(o => o.text === method[1])!.id], [0, 1])).toBe(false);
  });

  it("keeps a useful example once and preserves saved ordering puzzles and repair prompts", () => {
    const concept = "A class plants twelve seeds. Four do not sprout.";
    const step = activity("math-subtraction", concept);
    expect(render(step, method).split(concept)).toHaveLength(2);
    expect(render(step).split(concept)).toHaveLength(2);
    const puzzle = render({ ...step, puzzleOrder: [1, 0] });
    expect(puzzle).toContain(concept);
    expect(puzzle).toContain("Choose the pieces in order");
    expect(puzzle).not.toContain('type="range"');
  });

  it.each(["math-ratios", "arts-color-mixture", "science-forces"])("retains one interactive model and slider for %s", slug => {
    const step = activity(slug);
    const html = render(step, method);
    expect(html.match(/type="range"/g)).toHaveLength(1);
    expect(html).toContain("What happens at this setting?");
    expect(html).toContain('role="img"');
    expect(html).not.toMatch(/Drag a checkpoint|Evidence step|data-bridge-observation|Apply “/);
  });
});
