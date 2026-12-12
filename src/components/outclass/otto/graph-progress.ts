export type GraphProgress = { found: number[]; message: string };

export function checkPoint(found: number[], goals: number[], index: number, y: number, goalY: number): GraphProgress {
  if (found.includes(index)) return { found, message: "You found this point already. Look for the other crossing." };
  if (!goals.includes(index)) return {
    found,
    message: y < goalY ? "Your point is below the target. Look for a higher y-value."
      : "Your point is above the target. Look for a lower y-value.",
  };
  const accepted = [...found, index];
  return { found: accepted, message: accepted.length < goals.length
    ? "One crossing found! Move the dot to the other crossing." : "" };
}

// Each authored challenge takes a signed whole number. Avoid JS coercion
// of blank strings, formulas, hex and rounded near-integers.
export function checkPrediction(text: string, answer: number) {
  const normalized = text.trim().replace(/^−/, "-");
  if (!/^[+-]?\d+(?:\.0+)?$/.test(normalized)) return "invalid";
  return Number(normalized) === answer ? "correct" : "retry";
}

export function toggleSign(text: string) {
  const value = text.trim();
  return /^[-−]/.test(value) ? value.slice(1) : "−" + value.replace(/^\+/, "");
}
