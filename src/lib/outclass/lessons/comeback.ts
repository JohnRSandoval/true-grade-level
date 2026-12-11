import { placementOrder, sequenceOrder } from "../adaptive-order";
import type { DashboardNode } from "../dashboard";
import { skillPracticeSteps } from "../skill-practice-steps";
import { strandFor } from "../strands";
import { challengeFor } from "./challenges";
import { numberUnit } from "./numbers";

// This is an unscored rehearsal. Only use dedicated practice material here.
// No diagnostic, check or review items are read or sent to this page.
export function comebackCard(node: DashboardNode, seed: string, variant: number) {
  const steps = skillPracticeSteps(node);
  function example(index: number) {
    const q = challengeFor(node.slug, index);
    if (!q) return;
    const unit = numberUnit(q.prompt, q.options);
    const order = placementOrder(seed, index, node.id, q.correctIndex, q.options.length);
    return {
      prompt: q.prompt, hint: q.hints?.[0], exhibit: q.exhibit,
      options: unit === undefined ? order.map(i => q.options[i]) : undefined, unit,
      answer: q.options[q.correctIndex], explanation: q.explanation,
    };
  }
  const first = example(variant);
  const retry = first && example((variant + 1) % 4);
  const order = sequenceOrder(seed, node.id, steps.length);
  const secondOrder = sequenceOrder(seed + "-retry", node.id, steps.length);
  if (secondOrder.every((n, i) => n === order[i])) {
    // Swapping two adjacent pieces can produce a solved board.
    const i = order[0] === 0 ? 0 : 1;
    [secondOrder[i], secondOrder[i + 1]] = [secondOrder[i + 1], secondOrder[i]];
  }
  return {
    id: node.id, title: node.title, topic: strandFor(node.slug).title, steps,
    exercises: [{ order, example: first }, { order: secondOrder, example: retry?.prompt === first?.prompt ? undefined : retry }],
  };
}

export type ComebackCard = ReturnType<typeof comebackCard>;
