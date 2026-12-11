import { optionOrder } from "./option-order";

// Use a separate shuffle per assignment. The existing block-based order is
// still needed for older sessions. Its last slot is predictable by elimination.
export function placementOrder(seed: string, ordinal: number, item: string, correct: number, length: number) {
  return optionOrder(seed + ":placement:" + ordinal + ":" + item, 0, item, correct, length);
}

// A reconstruction exercise should never start with every step already in place.
export function sequenceOrder(seed: string, concept: string, length: number) {
  const order = placementOrder(seed, 0, concept, 0, length);
  if (order.length > 1 && order.every((id, i) => id === i)) order.push(order.shift()!);
  return order;
}
