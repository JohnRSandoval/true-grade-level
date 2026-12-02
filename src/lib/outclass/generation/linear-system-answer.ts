type Equation = readonly [x: bigint, y: bigint, total: bigint];
type Fraction = readonly [numerator: bigint, denominator: bigint];

const systemPrompt = /^solvethesystem(?:of(?:linear)?equations)?:(.+?)(?:and|[,;])(.+)$/;

function compactMath(text: string) {
  return text.toLowerCase().replace(/\s+/g, "").replace(/−/g, "-").replace(/⁄/g, "/");
}

function coefficient(value: string) {
  if (value === "-") return -1n;
  return !value || value === "+" ? 1n : BigInt(value);
}

function equation(text: string): Equation | null {
  const match = text.match(/^([+-]?\d{0,6})x([+-]\d{0,6})y=([+-]?\d{1,6})$/);
  return match && [coefficient(match[1]), coefficient(match[2]), BigInt(match[3])];
}

function fraction(text: string): Fraction | null {
  const match = text.match(/^([+-]?\d{1,9})(?:\.(\d{1,9})|\/(\d{1,9}))?$/);
  if (!match) return null;
  const [, integer, decimal, divisor] = match;
  if (decimal) return [BigInt(integer + decimal), 10n ** BigInt(decimal.length)];
  const denominator = divisor ? BigInt(divisor) : 1n;
  return denominator === 0n ? null : [BigInt(integer), denominator];
}

function satisfies([a, b, total]: Equation, [x, xDen]: Fraction, [y, yDen]: Fraction) {
  return a * x * yDen + b * y * xDen === total * xDen * yDen;
}

export function hasCorrectLinearSystemOption(item: {
  prompt: string;
  options: readonly string[];
  correctIndex: number;
}) {
  const match = compactMath(item.prompt).replace(/[.?]$/, "").match(systemPrompt);
  if (!match) return true;
  const first = equation(match[1]);
  const second = equation(match[2]);
  // Only verify the supported two-variable format with a unique solution.
  if (!first || !second || first[0] * second[1] === first[1] * second[0]) return true;

  const solutions = item.options.flatMap((option, index) => {
    const label = compactMath(option);
    const pair = label.match(/^x=([^,]+),y=([^,]+)$/) ?? label.match(/^\(([^,]+),([^,]+)\)$/);
    const x = pair && fraction(pair[1]);
    const y = pair && fraction(pair[2]);
    return x && y && satisfies(first, x, y) && satisfies(second, x, y) ? [index] : [];
  });
  return solutions.length === 1 && solutions[0] === item.correctIndex;
}
