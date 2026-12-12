import katex from "katex";
import { describe, expect, it } from "vitest";
import { choiceQuality } from "./choice-quality";
import { topicGame, topicRetryRounds } from "./topic-games";
import { algebraRetries } from "./topic-retry-algebra";

type Check = (numbers: number[], text: string) => boolean;
const arch = (x: number) => 25 - (x - 6) ** 2;
const fountain = (x: number) => 36 - (x - 7) ** 2;
const oldTrack = (x: number) => (x - 13) ** 2 + 4;

// Model each standalone prompt and apply the same calculation to all four answers.
const checks: Record<keyof typeof algebraRetries, [Check, Check, Check]> = {
  "math-quadratics": [
    ([x]) => x !== 9 && arch(x) === arch(9),
    ([a, b]) => a < b && fountain(a) === 20 && fountain(b) === 20,
    ([shift, power, base]) => [9, 10, 12].every(x => (x + shift) ** power + base === oldTrack(x + 3) + 2),
  ],
  "math-logarithms": [
    ([level]) => 3 ** level === 81,
    ([n, d = 1]) => n / d === 4 ** -2,
    ([amount], text) => (text.includes("falls") ? -amount : amount) === Math.log2(32 / 8) - Math.log2(32),
  ],
  "math-equations": [
    ([x]) => 5 * x + 15 === 75,
    ([a, b, c, d]) => [0, 1].every(x => a * x + b === 4 * (x + 5) && c * x + d === 2 * x + 36),
    ([x]) => 7 * x - 4 === 5 * x + 30,
  ],
  "math-slope": [
    ([a, b]) => a / b === (10 - 4) / (5 - (-3)),
    ([y]) => (y - 8) / (10 - 1) === (16 - 8) / (13 - 1),
    ([x, y]) => (y - 6) / (x - 2) === 2 / 3,
  ],
  "math-linear-graphs": [
    ([m, b]) => 2 * m + b === 13 && 6 * m + b === 25,
    ([n]) => 6 * n + 12 === 84,
    ([m, b]) => [0, 5].every(n => m * n + b === 4 * n + 6 + 3 - n),
  ],
  "math-linear-systems": [
    ([a, b, total]) => a === 2 && b === 4 && total === 52,
    ([c, b]) => c + b === 19 && 2 * c + 5 * b === 62,
    ([s]) => 2 * s + 4 * (22 - s) === 72,
  ],
};

describe("algebra game retries", () => {
  for (const [slug, tests] of Object.entries(checks)) {
    for (const [index, check] of tests.entries()) {
      it(slug + " round " + (index + 1) + " has a fresh problem and a unique solution", () => {
        const game = topicGame(slug)!;
        const first = game.rounds[index];
        const retry = topicRetryRounds(slug, game)![index];
        const { prompt, options, correctIndex, explanation } = retry;
        expect(prompt).not.toBe(first.prompt);
        expect(options[correctIndex]).not.toBe(first.options[first.correctIndex]);
        expect(explanation).not.toBe(first.explanation);
        expect(options.filter(option => check((option.match(/-?\d+/g) ?? []).map(Number), option)))
          .toEqual([options[correctIndex]]);
        expect(choiceQuality(options, correctIndex)).toBeGreaterThanOrEqual(0.85);
        for (const text of [prompt, ...options, explanation]) {
          const pieces = text.split("$");
          expect(pieces.length % 2, text).toBe(1);
          for (let i = 1; i < pieces.length; i += 2) katex.renderToString(pieces[i], { throwOnError: true });
        }
      });
    }
  }
});
