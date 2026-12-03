import { createHash } from "node:crypto";

function shuffled(values: number[], seed: string) {
  const bytes = createHash("sha256").update(seed).digest();
  for (let i = values.length - 1; i > 0; i--) {
    const j = bytes[i] % (i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

// Return canonical option indices in display order. Each block uses every answer position once.
export function optionOrder(seed: string | undefined, ordinal: number, item: string, correct: number, length: number) {
  const order = Array.from({ length }, (_, i) => i);
  if (!seed || length < 2) return order;
  const block = Math.floor(ordinal / length);
  const slots = shuffled([...order], seed + ":block:" + block);
  if (block > 0) {
    // Moving only the first two slots leaves the preceding block’s final slot independently reproducible.
    if (length === 2) slots.splice(0, 2, ...shuffled([...order], seed + ":block:0"));
    else if (slots[0] === shuffled([...order], seed + ":block:" + (block - 1)).at(-1))
      [slots[0], slots[1]] = [slots[1], slots[0]];
  }
  const distractors = shuffled(order.filter(i => i !== correct), seed + ":item:" + item);
  distractors.splice(slots[ordinal % length], 0, correct);
  return distractors;
}

export function promptKey(prompt: string) {
  return prompt.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
