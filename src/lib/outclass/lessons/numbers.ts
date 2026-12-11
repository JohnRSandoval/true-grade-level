// Compare exact values so fractions and terminating decimals can be written either way.
export function parseNumberAnswer(input: string) {
  if (input.length > 32) return;
  const value = input.trim().replace("−", "-");
  const fraction = /^([+-]?\d+)\s*\/\s*(\d+)$/.exec(value);
  if (fraction) {
    const denominator = BigInt(fraction[2]);
    if (denominator !== 0n) return { numerator: BigInt(fraction[1]), denominator };
    return;
  }
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return;
  const places = value.split(".")[1]?.length ?? 0;
  return { numerator: BigInt(value.replace(".", "")), denominator: 10n ** BigInt(places) };
}

function splitUnit(option: string) {
  const match = /^(\$)?([+\-−]?(?:\d+\/\d+|\d+(?:\.\d+)?|\.\d+))\s*(%|°|°C|m\/s²|m\/s|L\/min|mmol\/s|km|mm|cm|m|s|g|kg|mL|L|km²|cm²|m²|m³|in³|ft²|g\/cm³|h|min|Hz|N|cup|cups)?$/.exec(option.trim());
  if (!match || (match[1] && match[3])) return;
  const value = parseNumberAnswer(match[2]);
  if (value) return { ...value, unit: match[1] ?? match[3] ?? "" };
}

function equal(a: { numerator: bigint; denominator: bigint }, b: { numerator: bigint; denominator: bigint }) {
  return a.numerator * b.denominator === b.numerator * a.denominator;
}

// A question about representation (e.g. lowest terms) still needs its original choices.
export function numberUnit(prompt: string, options: string[]) {
  if (/\b(?:simplest|lowest|reduced|equivalent|same point|belongs|closest|which)\b/i.test(prompt)) return;
  const values = options.map(splitUnit);
  const first = values[0];
  if (first && values.every((v, i) => v?.unit === first.unit && values.slice(0, i).every(prev => prev && !equal(prev, v)))) {
    return first.unit;
  }
}

export function checkNumberAnswer(input: string, expected: string) {
  const actual = parseNumberAnswer(input), key = splitUnit(expected);
  return !!actual && !!key && equal(actual, key);
}
