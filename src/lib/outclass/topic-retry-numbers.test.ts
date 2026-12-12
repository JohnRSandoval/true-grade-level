import katex from "katex";
import { describe, expect, it } from "vitest";
import { choiceQuality } from "./choice-quality";
import { topicGame, topicRetryRounds } from "./topic-games";
import { numberRetries } from "./topic-retry-numbers";

type Check = (values: number[], option: string) => boolean;
const pinkLeads = (beat: number) => 3 * 3 ** beat > 8 * 2 ** beat;
const solutions: Record<keyof typeof numberRetries, [Check, Check, Check]> = {
  "math-exponential-growth": [
    ([count]) => count === 3 * 2 ** 4,
    ([a, b], rule) => [0, 1, 2].every(n => (rule.includes("+") ? a + b * n : a * b ** n) === [5, 15, 45][n]),
    ([beat]) => pinkLeads(beat) && !Array.from({ length: beat }, (_, i) => i).some(pinkLeads),
  ],
  "math-factoring": [
    ([a, b]) => a + b === 13 && a * b === 36,
    ([a, b]) => a + b === 5 && a * b === -24,
    ([a]) => a - 9 === -5 && -9 * a === -36,
  ],
  "math-fractions": [
    ([n, d]) => n / d === Math.max(4 / 5, 3 / 4, 7 / 10, 2 / 5),
    ([n, d]) => 3 * n > d && 2 * n < d,
    ([n, d]) => n * 12 === d * (5 * 2 - 7),
  ],
  "math-ratios": [
    ([lime]) => 3 * (64 - lime) === 5 * lime,
    ([silver]) => silver * 3 === 5 * 12,
    ([added]) => (35 + added) * 3 === 27 * 5,
  ],
  "math-percents": [
    ([price]) => 100 * price === 90 * (100 - 20),
    ([total]) => 100 * total === 80 * (100 + 15),
    ([final]) => 100 ** 2 * final === 100 * (100 + 20) * (100 - 20),
  ],
  "math-simple-probability": [
    ([n, d]) => n * (4 + 5 + 3) === d * (5 + 3),
    ([n, d]) => n * (12 - 1) === d * (5 - 1),
    ([added]) => 2 * (4 + added) === 5 + 3 + 4 + added,
  ],
};

describe("Fresh number challenges for missed Otto rounds", () => {
  for (const [slug, checks] of Object.entries(solutions)) {
    for (const [index, check] of checks.entries()) {
      it(slug + " round " + (index + 1) + " has a new, unambiguous solution after shuffling", () => {
        const game = topicGame(slug)!;
        const original = game.rounds[index];
        const retry = topicRetryRounds(slug, game)![index];
        const answer = retry.options[retry.correctIndex];
        expect(retry.prompt).not.toBe(original.prompt);
        expect(answer).not.toBe(original.options[original.correctIndex]);
        expect(retry.options.filter(text => check((text.match(/-?\d+/g) ?? []).map(Number), text))).toEqual([answer]);
        expect(choiceQuality(retry.options, retry.correctIndex)).toBeGreaterThanOrEqual(0.85);
        for (const text of [retry.prompt, ...retry.options, retry.explanation]) {
          const parts = text.split("$");
          expect(parts.length % 2).toBe(1);
          for (let i = 1; i < parts.length; i += 2) katex.renderToString(parts[i], { throwOnError: true });
        }
      });
    }
  }
});
