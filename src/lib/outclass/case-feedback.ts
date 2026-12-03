import { starterPracticeSteps } from "./skill-practice-steps";

const explanations: Record<string,string> = {
  "math-count-and-compare:0": "Tray B holds five beads. That is one more than tray C and two more than tray A.",
  "math-addition-within-twenty:0": "Start at 8. Add 2 to make 10, then add the remaining 5 to reach 15.",
  "math-equal-groups:0": "Each box adds another three sticks. Count 3, 6, 9, 12.",
  "math-multiplication-arrays:0": "Three rows of five tiles make 5 + 5 + 5, or 15 tiles.",
  "math-equivalent-fractions:0": "Splitting each half into four pieces makes eight equal pieces in all. Four of them still cover half.",
  "math-ratios:0": "Eight blue scoops is four times the original two. Multiply three yellow scoops by four as well to get twelve.",
  "math-ratios:1": "15 cm is three groups of 5 cm in the model. Three groups of 2 m make 6 m in real life.",
  "math-linear-graphs:0": "From minute zero to minute one, the water rises from 2 to 5 liters. That increase of 3 liters happens again in the next minute.",
  "math-linear-graphs:1": "The vertical intercept is where time is zero. At that point the candle is 12 cm tall.",
  "math-linear-graphs:2": "The $4 fee is paid once. Each hour adds another $3, so the total is 4 + 3h.",
  "math-linear-systems:0": "At two miles, each fare is $9. That is the intersection, where the two rules give the same cost.",
  "math-quadratics:0": "The heights rise to 4 m at 2 seconds and fall symmetrically afterward. The turning point is the vertex.",
  "math-probability:0": "There are ten tiles altogether and three are gold. That gives three favorable draws out of ten equally likely draws.",
  "science-weather-records:0": "Tuesday reaches 16°C. Both of the other readings are lower.",
  "science-evidence:0": "The 4 mg/L reading is smaller than both 7 and 6. This describes the samples at the time they were measured.",
  "science-forces:0": "For the same net force, acceleration is force divided by mass. Dividing by 2 kg gives the largest acceleration.",
  "science-kinetics:0": "Product increases by 4 mmol in 10 seconds. Divide 4 by 10 to get 0.4 mmol per second.",
  "engineering-optimization:0": "The $12 design exceeds the budget. Among the two affordable designs, the $10 option carries the larger load of 9 kg.",
  "arts-repeat-shapes:0": "Read the border in pairs. Each circle is followed by a square, so the next pair begins with a circle.",
  "arts-patterning:0": "Look for the shortest piece that can make the entire print when repeated. Here it is two circles and a triangle.",
  "arts-value-contrast:0": "Compare the distance between the lightness values. The darkest and lightest are 75 units apart.",
  "arts-color-mixture:1": "White makes a tint. It increases the lightness while keeping the swatches in the blue family.",
  "arts-composition:0": "The large circle differs from its neighbors in both size and value. Those contrasts give it visual emphasis.",
  "arts-rhythm:0": "The shape stays a circle. The repeated change from small to large is what establishes the beat.",
};
export function caseFeedback(slug: string, index: number, answer: string) {
  const cue = starterPracticeSteps[slug]?.[1];
  return explanations[slug + ":" + index] ?? ("The answer is “" + answer.replace(/[.]$/, "") + "”." + (cue ? " " + cue + "." : ""));
}
