import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it, vi } from "vitest";
import { choiceQuality } from "./choice-quality";
import { usableActivity } from "./otto-activity";
import { skillCases } from "./skill-cases";
import { skillCheckCompanions } from "./skill-check-companions";
import { topicGame } from "./topic-games";

// Check each of the four choices independently, including the distractors.
type Test = (values: number[], option: string) => boolean;
const height = (x: number) => (x - 5) ** 2 + 2;
const winners: Record<string, [Test, Test, Test]> = {
  "math-quadratics": [
    ([x]) => x > 5 && height(x) === height(3),
    ([x, y]) => height(x) === 11 && height(y) === 11 && x < y,
    ([shift, power, y]) => -shift === 5 + 2 && power === 2 && y === height(5) - 1,
  ],
  "math-logarithms": [
    ([n]) => 2 ** n === 64,
    ([a, b = 1]) => Math.log2(a / b) === -3,
    ([n], text) => (text.includes("rises") ? n : -n) === Math.log2(4),
  ],
  "math-equations": [
    ([x]) => 4 * x - 7 === 29,
    ([a, b, c, d]) => a === 3 && b === -4 * a && c === 2 && d === 5,
    ([x]) => 5 * x + 6 === 3 * x + 32,
  ],
  "math-slope": [
    ([a, b]) => a / b === (5 - 14) / (2 - (-4)),
    ([y]) => (y - 14) / (-2 - (-4)) === -1.5,
    ([x, y]) => (y - 6) / (x - 4) === -1.5,
  ],
  "math-linear-graphs": [
    ([m, b]) => 2 * m + b === 18 && 5 * m + b === 33,
    ([p]) => 5 * p + 8 === 48,
    ([m, b]) => m === 5 + 1 && b === 8 - 4,
  ],
  "math-linear-systems": [
    ([g, b, count]) => g === 6 && b === 4 && count === 74,
    ([g, b]) => g + b === 14 && 6 * g + 4 * b === 74,
    ([b]) => 6 * (17 - b) + 4 * b === 82,
  ],
  "math-exponential-growth": [
    ([pixels]) => pixels === 5 * 2 ** 3,
    ([initial, base], option) => option.endsWith("^n$") && initial === 3 && initial * base ** 2 === 27,
    ([n]) => 3 ** (n + 1) > 5 * 2 ** n && 3 ** n <= 5 * 2 ** (n - 1),
  ],
  "math-factoring": [
    ([a, b]) => a + b === 11 && a * b === 24,
    ([a, b]) => a + b === 4 && a * b === -45,
    ([a]) => a - 7 === -2 && -7 * a === -35,
  ],
  "math-fractions": [
    ([a, b]) => a / b === Math.max(2 / 3, 5 / 8, 7 / 12, 1 / 2),
    ([a, b]) => a / b > 0.5 && a / b < 0.75,
    ([a, b]) => 20 * a === (15 - 14) * b,
  ],
  "math-ratios": [
    ([red]) => (35 - red) / red === 3 / 2,
    ([yellow]) => yellow / 6 === 3 / 2,
    ([added]) => (24 + added) / 20 === 3 / 2,
  ],
  "math-percents": [
    ([tag]) => tag === 80 * 0.75,
    ([total]) => total === 60 + 60 / 10,
    ([end]) => end === 80 * 1.25 * 0.75,
  ],
  "math-simple-probability": [
    ([a, b]) => a / b === (3 + 2) / 10,
    ([a, b]) => a / b === (3 - 1) / (10 - 1),
    ([extra]) => (3 + extra) / (12 + extra) === 0.5,
  ],
};

describe("instant topic games", () => {
  const graph = readFileSync("supabase/seed_outclass.sql", "utf8");
  const bank = readFileSync("supabase/seed_outclass_items.sql", "utf8");

  it("matches exact catalog slugs and leaves unsupported requests to the caller", () => {
    const catalog = [...graph.matchAll(/^  \('math', '(math-[a-z-]+)',/gm)].map(match => match[1]);
    expect(catalog.filter(slug => topicGame(slug)).sort()).toEqual(Object.keys(winners).sort());
    for (const slug of ["math-quadratic", "math-quadratics-extra", "__proto__", "constructor", ""]) {
      expect(topicGame(slug)).toBeUndefined();
    }
  });

  for (const [slug, tests] of Object.entries(winners)) {
    it(slug + " has three original, playable rounds with exactly one correct result each", () => {
      const game = topicGame(slug)!;
      expect(usableActivity(game)).toEqual(game);
      expect(new Set(game.rounds.map(round => round.prompt)).size).toBe(3);
      for (const [i, round] of game.rounds.entries()) {
        const { prompt, options, correctIndex, explanation } = round;
        expect(options.filter(option => tests[i]((option.match(/-?\d+/g) ?? []).map(Number), option)), prompt)
          .toEqual([options[correctIndex]]);
        expect(choiceQuality(options, correctIndex), prompt).toBeGreaterThanOrEqual(0.85);
        expect(bank).not.toContain(prompt.replaceAll("'", "''"));
        expect(skillCases[slug]?.map(([question]) => question)).not.toContain(prompt);
        expect(skillCheckCompanions[slug]?.[0]).not.toBe(prompt);
        for (const text of [prompt, explanation, ...options]) {
          const pieces = text.split("$");
          expect(pieces.length % 2, text).toBe(1);
          for (let j = 1; j < pieces.length; j += 2) katex.renderToString(pieces[j], { throwOnError: true });
        }
      }
    });
  }

  it("shuffles each new game without mutating earlier plays or changing keys", () => {
    const random = vi.spyOn(Math, "random");
    try {
      random.mockReturnValue(0);
      const first = topicGame("math-quadratics")!;
      const original = structuredClone(first);
      random.mockReturnValue(0.9999);
      const second = topicGame("math-quadratics")!;
      expect(first).toEqual(original);
      for (const [i, round] of first.rounds.entries()) {
        const next = second.rounds[i];
        expect(round.options).not.toEqual(next.options);
        expect(round.options[round.correctIndex]).toBe(next.options[next.correctIndex]);
      }
    } finally {
      random.mockRestore();
    }
  });
});
