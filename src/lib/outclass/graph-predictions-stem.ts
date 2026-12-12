import type { GraphPrediction } from "./graph-predictions";

export const stemPredictions = {
  "science-density": {
    prompt: "A larger sample of the same material has a volume of 14 cm³. What is its mass?",
    unit: "g",
    answer: 42,
    hint: "Divide mass by volume at the goal. Use that many grams for each cubic centimeter of the larger sample.",
    explanation: "At the goal, 8 cm³ has a mass of 24 g. The density is 24 ÷ 8 = 3 g/cm³. For 14 cm³, the mass is 14 × 3 = 42 g.",
  },
  "science-forces": {
    prompt: "Reverse the net force at the goal and double its strength. What is the signed acceleration of the same cart?",
    unit: "m/s²",
    answer: -6,
    hint: "Reversing the force changes the sign of the acceleration. How does doubling the force affect its size if mass stays fixed?",
    explanation: "The goal force is +6 N. Reversing and doubling it gives −12 N. Divide by the 2 kg mass to get −6 m/s². The minus sign shows the reversed direction.",
  },
  "engineering-loops": {
    prompt: "The counter pauses at 17. Without resetting it, how many more passes will bring it to 38?",
    unit: "passes",
    answer: 7,
    hint: "Find how much the counter still needs to increase. Divide that change by the amount added in one pass.",
    explanation: "The counter needs 38 − 17 = 21 more units. Each pass adds 3, so it takes 21 ÷ 3 = 7 more passes.",
  },
  "engineering-binary": {
    prompt: "Start with the all-ones bit pattern for 31. Append three more 1 bits on the right. What is the new unsigned value in decimal?",
    unit: "",
    answer: 255,
    hint: "Appending a bit shifts every old bit one place left, doubling its value. The new 1 adds one more. Repeat for each bit.",
    explanation: "Each new 1 doubles the previous value and adds 1. Starting at 31 gives 63, then 127, then 255. The final pattern is 11111111.",
  },
  "engineering-complexity": {
    prompt: "At the goal, 28 pairs have been compared. Add two items. How many extra comparisons are needed to cover every new pair once?",
    unit: "comparisons",
    answer: 17,
    hint: "Add one item at a time. Each new item pairs with every item already there, including any item you just added.",
    explanation: "The goal has 8 items. The first new item adds 8 pairs. The second adds 9, including its pair with the first new item. That makes 8 + 9 = 17 extra comparisons.",
  },
  "engineering-optimization": {
    prompt: "Use all 24 m of fencing. If the width is 2 m greater than the best width, how much area do you lose compared with the maximum?",
    unit: "m²",
    answer: 4,
    hint: "Start at the peak. When the width increases, shorten the other side by the same amount. Compare the new area with the peak.",
    explanation: "The best rectangle is 6 m by 6 m, with area 36 m². Widening it to 8 m leaves a length of 4 m. Its area is 32 m², so the loss is 36 − 32 = 4 m².",
  },
} satisfies Record<string, GraphPrediction>;
