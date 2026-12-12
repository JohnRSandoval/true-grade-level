import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it, vi } from "vitest";
import { choiceQuality } from "./choice-quality";
import { usableActivity } from "./otto-activity";
import { skillCases } from "./skill-cases";
import { skillCheckCompanions } from "./skill-check-companions";
import { topicGame, topicRetryRounds } from "./topic-games";
import { mathMissions } from "./topic-games-math";

// Check each of the four choices independently, including the distractors.
type Test = (values: number[], option: string) => boolean;

function winningChoices(options: string[], test: Test) {
  return options.filter(option => {
    const numbers = option.replaceAll("−", "-").match(/[+-]?\d+(?:\.\d+)?/g) ?? [];
    return test(numbers.map(Number), option);
  });
}

function median(...values: number[]) {
  const sorted = values.sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
}

// Sample the entire feasible range plus counts past both boundaries. This
// distinguishes strict from inclusive signs as well as reversed directions.
function allowedCounts(symbol: "s" | "c", allowed: (n: number) => boolean): Test {
  return (_, option) => {
    const rule = option.match(/^\$([sc])(<|>|\\le|\\ge)\s*(\d+)\$$/);
    if (!rule || rule[1] !== symbol) return false;
    const bound = Number(rule[3]);
    for (let n = 0; n <= 16; n++) {
      const accepts = rule[2] === "<" ? n < bound : rule[2] === ">" ? n > bound
        : rule[2] === "\\le" ? n <= bound : n >= bound;
      if (accepts !== allowed(n)) return false;
    }
    return true;
  };
}

const height = (x: number) => (x - 5) ** 2 + 2;
const winners: Record<string, [Test, Test, Test]> = {
  "math-signed-numbers": [
    ([position]) => position === -11 + 7,
    ([change]) => -3 + change === -12,
    ([rise]) => -8 - 6 + rise === -5,
  ],
  "math-powers": [
    ([count]) => count === 3 ** 3,
    ([extra]) => extra + 5 ** 2 === 2 ** 5,
    ([turns]) => 4 ** turns === 256,
  ],
  "math-inequalities": [
    ([hours]) => 18 + 7 * hours <= 60 && 18 + 7 * (hours + 1) > 60,
    ([tickets]) => 6 * tickets - 90 > 30 && 6 * (tickets - 1) - 90 <= 30,
    allowedCounts("s", stops => 50 - 4 * stops >= 14),
  ],
  "math-triangle-area": [
    ([area]) => 2 * area === 8 * 5,
    ([height]) => 12 * height / 2 === 54,
    ([area]) => 2 * area === 10 * 6,
  ],
  "math-pythagorean-theorem": [
    ([distance]) => distance > 0 && distance ** 2 === 9 ** 2 + 12 ** 2,
    ([side]) => side > 0 && side ** 2 + 12 ** 2 === 20 ** 2,
    ([distance]) => distance > 0 && (distance / 2) ** 2 === (9 - (-3)) ** 2 + (7 - 2) ** 2,
  ],
  "math-similarity": [
    ([model]) => model * 12 === 20 * 3,
    ([slope]) => slope * 6 === 8 * 15,
    ([height]) => height * 8 === 3 * 20,
  ],
  "math-mean": [
    ([each]) => 3 * each === 12 + 8 + 16,
    ([fourth]) => (10 + 16 + 14 + fourth) / 4 === 15,
    ([average]) => 6 * average === 5 * 18 + 30,
  ],
  "math-median": [
    ([time]) => time === median(19, 12, 23, 16, 10),
    ([time]) => time === median(32, 24, 36, 28),
    ([time]) => time === median(8, 10, 11, 14, 18, 9),
  ],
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

const retryWinners: Record<string, [Test, Test, Test]> = {
  "math-signed-numbers": [
    ([floor]) => floor === -6 + 10,
    ([change]) => -8 + change === 5,
    ([earned]) => -5 - 8 + earned === 2,
  ],
  "math-powers": [
    ([photos]) => photos === 5 ** 3,
    ([extra]) => extra + 4 ** 3 === 3 ** 4,
    ([turns]) => 2 ** turns === 128,
  ],
  "math-inequalities": [
    ([count]) => 8 + 5 * count <= 53 && 8 + 5 * (count + 1) > 53,
    ([wins]) => 12 + 4 * wins > 40 && 12 + 4 * (wins - 1) <= 40,
    allowedCounts("c", cycles => 72 - 6 * cycles > 12),
  ],
  "math-triangle-area": [
    ([area]) => 2 * area === 14 * 8,
    ([base]) => 7 * base / 2 === 42,
    ([area]) => 2 * area === 9 * 8,
  ],
  "math-pythagorean-theorem": [
    ([diagonal]) => diagonal > 0 && diagonal ** 2 === 24 ** 2 + 10 ** 2,
    ([side]) => side > 0 && side ** 2 + 7 ** 2 === 25 ** 2,
    ([distance]) => distance > 0 && (distance / 3) ** 2 === (9 - 1) ** 2 + (4 - (-2)) ** 2,
  ],
  "math-similarity": [
    ([map]) => map * 18 === 6 * 27,
    ([height]) => height * 8 === 12 * 14,
    ([height]) => height * 16 === 10 * 24,
  ],
  "math-mean": [
    ([each]) => each * 4 === 7 + 13 + 16 + 8,
    ([third]) => (19 + 21 + third) / 3 === 22,
    ([average]) => 5 * average === 4 * 7 + 12,
  ],
  "math-median": [
    ([score]) => score === median(70, 35, 90, 55, 40),
    ([pages]) => pages === median(80, 56, 64, 72),
    ([length]) => length === median(5, 6, 8, 10, 12, 11),
  ],
};

describe("instant topic games", () => {
  const graph = readFileSync("supabase/seed_outclass.sql", "utf8");
  const bank = readFileSync("supabase/seed_outclass_items.sql", "utf8");

  it("matches exact catalog slugs and leaves unsupported requests to the caller", () => {
    const catalog = [...graph.matchAll(/^  \('math', '(math-[a-z-]+)',/gm)].map(match => match[1]);
    expect(catalog.filter(slug => topicGame(slug)).sort()).toEqual(Object.keys(winners).sort());
    expect(Object.keys(mathMissions).sort()).toEqual(Object.keys(retryWinners).sort());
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
        expect(winningChoices(options, tests[i]), prompt).toEqual([options[correctIndex]]);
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

  for (const [slug, tests] of Object.entries(retryWinners)) {
    it(slug + " has a unique mathematical answer for every shuffled retry", () => {
      const rounds = topicRetryRounds(slug, topicGame(slug)!)!;
      expect(rounds).toHaveLength(tests.length);
      for (const [i, { options, correctIndex, prompt }] of rounds.entries()) {
        expect(winningChoices(options, tests[i]), prompt).toEqual([options[correctIndex]]);
        expect(choiceQuality(options, correctIndex), prompt).toBeGreaterThanOrEqual(0.85);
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
