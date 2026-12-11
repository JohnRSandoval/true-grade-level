// A screening heuristic, not a probability of correctness. Keep it separate
// from parsing so existing assignments can always be resumed and scored.
const giveaway = /^(?:(?:none|all|both) of (?:the )?(?:above|these|those)|(?:both )?[a-d] (?:and|or) [a-d]|i (?:do not|don't) know)[.!]?$/i;
const absolute = /\b(always|never|impossible|guarantees?|every time|without exception)\b/i;
const hedge = /\b(may|might|could|likely|sometimes|tends? to|suggests?)\b/i;
const naturalText = /\p{L}{2}/u;

export function choiceQuality(options: readonly string[], correctIndex: number): number {
  const choices = options.map(s => s.normalize("NFKC").replace(/\s+/g, " ").trim());
  const answer = choices[correctIndex];
  if (choices.length !== 4 || !answer || choices.some(s => !s || giveaway.test(s))
    || new Set(choices.map(s => s.toLowerCase())).size !== choices.length) return 0;
  const others = choices.filter((_, i) => i !== correctIndex);
  // Digit counts, signs and fractions legitimately differ in length.
  if (!choices.some(s => naturalText.test(s))) return 1;
  if (others.filter(s => absolute.test(s)).length >= 2 && !absolute.test(answer)) return 0.25;
  if (/\b(because|therefore|which means|so that)\b/i.test(answer) &&
    others.every(s => !/\b(because|therefore|which means|so that)\b/i.test(s))
    && answer.length > Math.max(...others.map(s => s.length)) + 8) return 0.3;
  const [short, median, long] = others.map(s => s.length).sort((a, b) => a - b);
  const difference = Math.max(answer.length - long, short - answer.length, 0);
  const ratio = (Math.max(answer.length, median) + 6) / (Math.min(answer.length, median) + 6);
  if (difference >= 10 && ratio >= 1.55) return 0.35;
  let score = 1;
  if (difference > 0) score -= Math.min(0.42, difference / 40 + Math.max(0, ratio - 1) * 0.25);
  if (hedge.test(answer) && others.every(s => !hedge.test(s))) score -= 0.15;
  if (/[.!?]$/.test(answer) && others.every(s => !/[.!?]$/.test(s))) score -= 0.22;
  return Math.max(0, score);
}
