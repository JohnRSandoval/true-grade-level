import type { LabKey } from "./catalog";

export type Mission =
  | { key: "fractions"; top: number; bottom: number; parts: number }
  | { key: "area"; area: number; fence: number }
  | { key: "slope"; a: [number, number]; b: [number, number] }
  | { key: "equations"; boxes: number; extra: number; total: number }
  | { key: "probability"; numerator: number; denominator: number }
  | { key: "data"; mean: number; median: number };

export const missions: { [K in LabKey]: Extract<Mission, { key: K }>[] } = {
  fractions: [
    { key: "fractions", top: 1, bottom: 2, parts: 6 },
    { key: "fractions", top: 2, bottom: 3, parts: 9 },
    { key: "fractions", top: 3, bottom: 4, parts: 12 },
  ],
  area: [
    { key: "area", area: 12, fence: 14 },
    { key: "area", area: 16, fence: 20 },
    { key: "area", area: 24, fence: 22 },
  ],
  slope: [
    { key: "slope", a: [-2, -1], b: [2, 3] },
    { key: "slope", a: [-1, -4], b: [3, 4] },
    { key: "slope", a: [-2, 5], b: [2, -3] },
  ],
  equations: [
    { key: "equations", boxes: 2, extra: 0, total: 8 },
    { key: "equations", boxes: 3, extra: 2, total: 11 },
    { key: "equations", boxes: 2, extra: 3, total: 17 },
  ],
  probability: [
    { key: "probability", numerator: 1, denominator: 2 },
    { key: "probability", numerator: 1, denominator: 4 },
    { key: "probability", numerator: 3, denominator: 8 },
  ],
  data: [
    { key: "data", mean: 6, median: 5 },
    { key: "data", mean: 5, median: 6 },
    { key: "data", mean: 4, median: 3 },
  ],
};

export function initialValues(key: LabKey): number[] {
  switch (key) {
    case "fractions": return [1, 4];
    case "area": return [4, 2];
    case "slope": return [0, 0];
    case "equations": return [2];
    case "probability": return [5];
    case "data": return [2, 4, 5, 6, 8];
  }
}

export const emptySample = { trials: 0, stars: 0, lastSlot: -1, batches: 0 };
export type Sample = typeof emptySample;

export function spin(sample: Sample, starSlots: number, count: number, random = Math.random): Sample {
  let { stars, lastSlot } = sample;
  for (let i = 0; i < count; i++) {
    lastSlot = Math.floor(random() * 8);
    if (lastSlot < starSlots) stars++;
  }
  return { trials: sample.trials + count, stars, lastSlot, batches: sample.batches + 1 };
}

export function adjust(key: LabKey, values: number[], index: number, value: number): number[] {
  const next = values.slice();
  next[index] = value;
  if (key === "fractions") next[0] = Math.min(next[1], next[0]);
  return next;
}

export function coordinates([x, y]: [number, number]) {
  return `(${x}, ${y})`;
}

export function equation(m: number, b: number) {
  if (!m) return `y = ${b}`;
  const coeff = Math.abs(m) === 1 ? "" : Math.abs(m);
  return `y = ${m < 0 ? "−" : ""}${coeff}x${b ? (b > 0 ? " + " : " − ") + Math.abs(b) : ""}`;
}

export function stats(values: number[]) {
  const ordered = [...values].sort((a, b) => a - b);
  const sum = values.reduce((a, b) => a + b, 0);
  return { sum, ordered, mean: sum / values.length, median: ordered[2] };
}

export type Range = [label: string, min: number, max: number];

type Model = {
  goal: string;
  predict: string;
  choices: number[];
  answer: number;
  controls: Range[];
  readout: string;
  hint: string | null;
  explanation: string;
};

export function model(mission: Mission, values: number[], sample = emptySample): Model {
  const [u, v] = values;
  switch (mission.key) {
    case "fractions": {
      const { top, bottom, parts } = mission;
      const factor = parts / bottom;
      const answer = top * factor;
      return {
        goal: `Match ${top}/${bottom} using a strip cut into ${parts} equal pieces.`,
        predict: "How many pieces will you shade?",
        choices: [top, top + parts - bottom, answer],
        answer,
        controls: [["Shaded pieces", 0, v], ["Equal pieces", 2, 12]],
        readout: `${u}/${v} ${u * bottom === v * top ? "=" : u * bottom < v * top ? "<" : ">"} ${top}/${bottom}`,
        hint: v !== parts ? `Cut your strip into ${parts} pieces first. Each piece of the top strip covers ${factor} smaller ones.`
          : u < answer ? "Shade more pieces until the ends of the colored parts line up."
          : u > answer ? "The lower strip is too full. Move its end to the left." : null,
        explanation: `Each piece split into ${factor}. Multiply both parts of ${top}/${bottom} by ${factor} to get ${answer}/${parts}. The shaded length stays the same.`,
      };
    }
    case "area": {
      const { area, fence } = mission;
      const current = u * v;
      const edge = 2 * (u + v);
      const sum = fence / 2;
      return {
        goal: `Plant ${area} square meters and use exactly ${fence} meters of fence.`,
        predict: "What must the width and height add up to in meters?",
        choices: [area, sum, fence],
        answer: sum,
        controls: [["Width (m)", 1, 8], ["Height (m)", 1, 8]],
        readout: `${current} m² planted · ${edge} m of fence`,
        hint: edge !== fence ? `The fence is ${Math.abs(edge - fence)} m too ${edge > fence ? "long" : "short"}. Each side has a twin, so changing one dimension by 1 m changes the fence by 2 m.`
          : current !== area ? `The fence fits. Keep the same sum and make the sides ${current > area ? "more different" : "closer together"} to ${current > area ? "decrease" : "increase"} the area.` : null,
        explanation: `${u} × ${v} gives ${area} unit squares. Two widths and two heights use 2 × (${u} + ${v}) = ${fence} meters of fence.`,
      };
    }
    case "slope": {
      const { a, b } = mission;
      const rise = b[1] - a[1];
      const run = b[0] - a[0];
      const m = rise / run;
      return {
        goal: `Pass through ${coordinates(a)} and ${coordinates(b)} with one line.`,
        predict: "How far up or down should y move for each step right?",
        choices: [-m, m, rise].sort((x, y) => x - y),
        answer: m,
        controls: [["Slope", -3, 3], ["y-intercept", -4, 4]],
        readout: equation(u, v),
        hint: u !== m ? `Moving right ${run} steps changes y by ${rise}. Divide that change by ${run} to get the slope.`
          : u * a[0] + v !== a[1] ? `Your line is parallel to the target. Slide it ${u * a[0] + v < a[1] ? "up" : "down"} by changing the intercept.` : null,
        explanation: `The slope is ${rise} ÷ ${run} = ${m}. At x = 0 the line crosses y = ${v}, so ${equation(u, v)} hits both points.`,
      };
    }
    case "equations": {
      const { boxes, extra, total } = mission;
      const left = boxes * u + extra;
      const answer = (total - extra) / boxes;
      return {
        goal: `Balance ${boxes} identical boxes${extra ? ` plus ${extra} kg` : ""} against ${total} kg.`,
        predict: "How many kilograms does one box weigh?",
        choices: [answer - 2, answer, total - extra],
        answer,
        controls: [["Each box (kg)", 1, 9]],
        readout: `${boxes} × ${u}${extra ? " + " + extra : ""} = ${left} kg · Target ${total} kg`,
        hint: left !== total ? `The boxes’ side is ${Math.abs(total - left)} kg too ${left > total ? "heavy" : "light"}. Adjusting each box by 1 kg moves the total by ${boxes} kg.` : null,
        explanation: `${extra ? `Remove ${extra} kg from both sides. ` : ""}Divide the remaining ${total - extra} kg equally between ${boxes} boxes. Each weighs ${answer} kg.`,
      };
    }
    case "probability": {
      const { numerator, denominator } = mission;
      const answer = 8 * numerator / denominator;
      const frequency = sample.trials ? `${sample.stars}/${sample.trials} stars (${(sample.stars / sample.trials * 100).toFixed(1)}%)` : "No spins yet";
      return {
        goal: `Give a star a ${numerator}/${denominator} chance, then run at least 25 spins.`,
        predict: "How many star slices will you need?",
        choices: [answer + 1, numerator === answer ? 8 - answer : numerator, answer],
        answer,
        controls: [["Star slices", 0, 8]],
        readout: `Chance ${u}/8 · ${frequency}`,
        hint: u !== answer ? "All eight slices have the same chance. Multiply the target fraction by 8. Changing the wheel starts a fresh sample."
          : sample.trials < 25 ? "The wheel is ready. Run 25 spins to compare the results with the prediction." : null,
        explanation: `${answer} of 8 equal slices give a ${answer * 12.5}% chance on each spin. You saw ${frequency}. Random outcomes can vary, even with a perfectly fair wheel.`,
      };
    }
    case "data": {
      const { mean, median } = mission;
      const current = stats(values);
      const answer = mean * 5;
      return {
        goal: `Adjust five scores to make the mean ${mean} and the median ${median}.`,
        predict: "What total do the five scores need?",
        choices: [median * 5, answer, mean * 4],
        answer,
        controls: values.map((_, i) => [`Score ${"ABCDE"[i]}`, 1, 10]),
        readout: `Mean ${current.mean} · Median ${current.median} · Total ${current.sum}`,
        hint: current.median !== median ? `In order, your scores are ${current.ordered.join(", ")}. Set one score to ${median}, two at or below it and two at or above it.`
          : current.mean !== mean ? `The middle is right. ${current.sum < answer ? "Add" : "Remove"} ${Math.abs(current.sum - answer)} points in total, keeping the middle score fixed.` : null,
        explanation: `Sharing ${answer} points equally gives ${mean} each. In order (${current.ordered.join(", ")}), the third score is ${median}. That’s the median.`,
      };
    }
  }
}
