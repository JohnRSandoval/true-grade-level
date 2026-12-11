import { z } from "zod";

export const studyExhibitSchema = z.object({
  kind: z.enum(["bars", "line", "motif", "palette", "composition"]),
  title: z.string(), axis: z.string(),
  points: z.array(z.object({ label: z.string(), value: z.number(), color: z.string().optional(),
    shape: z.enum(["circle", "square", "triangle"]).optional() })).min(2).max(10),
});
export type StudyExhibit = z.infer<typeof studyExhibitSchema>;

function plot(kind: "line" | "bars", title: string, axis: string, labels: string[], values: number[]): StudyExhibit {
  return { kind, title, axis, points: labels.map((label, i) => ({ label, value: values[i] })) };
}
function print(title: string, shapes: ("circle" | "square" | "triangle")[], sizes?: number[]): StudyExhibit {
  return { kind: "motif", title, axis: "size", points: shapes.map((shape, i) => ({
    label: "Mark " + (i + 1), value: sizes?.[i] ?? 2, shape, color: ["#5446A6", "#168774", "#BE6340"][["circle","square","triangle"].indexOf(shape)],
  })) };
}
const exhibits: Record<string, StudyExhibit> = {
  "math-subtraction:1": plot("bars", "Shell collections", "shells", ["Ben", "Ava"], [12, 8]),
  "math-place-value:0": plot("bars", "Base-ten blocks", "blocks", ["Hundreds", "Tens", "Ones"], [3, 2, 5]),
  "math-regrouping:0": plot("bars", "Class reading log", "pages", ["Monday", "Tuesday"], [38, 27]),
  "math-factors:1": plot("bars", "Flowers to share", "flowers", ["Red", "White"], [18, 30]),
  "math-fraction-units:0": { kind: "motif", title: "Paper strip", axis: "section", points:
    Array.from({ length: 5 }, (_, i) => ({
      label: "Section " + (i + 1), value: 1, shape: "square", color: i < 2 ? "#24478F" : "#DCE1EC",
    })) },
  "math-decimals:0": plot("bars", "Four amounts", "hundredths", ["0.82", "0.28", "0.80", "0.78"], [82, 28, 80, 78]),
  "math-percents:1": plot("bars", "Club size", "members", ["Before", "After"], [40, 50]),
  "math-slope:0": plot("line", "Tank volume", "L", ["1 min", "4 min"], [14, 8]),
  "math-slope:1": plot("line", "Two points on a line", "units high", ["x = −2", "x = 3"], [4, 4]),
  "math-exponential-growth:0": plot("bars", "A growing pattern", "tiles", ["Step 0", "Step 1", "Step 2"], [3, 9, 27]),
  "math-perimeter:0": plot("bars", "Triangle sides", "m", ["Side A", "Side B", "Side C"], [5, 6, 8]),
  "math-rectangle-area:0": plot("bars", "Mural rows", "tiles", ["Row 1", "Row 2", "Row 3", "Row 4", "Row 5"], [8, 8, 8, 8, 8]),
  "math-volume:0": plot("bars", "Layers in the block", "cubes", ["Bottom", "Layer 2", "Layer 3", "Top"], [8, 8, 8, 8]),
  "math-similarity:0": plot("bars", "Shadows at noon", "m", ["Post shadow", "Tree shadow"], [3, 12]),
  "math-mean:0": plot("bars", "Pages read each day", "pages", ["Day 1", "Day 2", "Day 3"], [4, 6, 11]),
  "math-median:0": plot("bars", "Time spent in line", "min", ["A", "B", "C", "D"], [2, 10, 4, 16]),
  "math-median:1": plot("bars", "Original scores", "points", ["A", "B", "C", "D", "E"], [3, 3, 5, 8, 9]),
  "math-simple-probability:0": plot("bars", "Spinner sectors", "sectors", ["Blue", "Red", "Gold"], [2, 3, 5]),
  "math-integrals:0": plot("line", "Speed over time", "m/s", ["0 s", "1 s", "2 s", "3 s"], [2, 4, 6, 8]),
  "science-density:0": plot("bars", "Equal-volume samples", "g", ["A", "B", "C"], [14, 21, 18]),
  "engineering-loops:0": plot("bars", "Moves between turns", "steps", ["Move 1", "Move 2", "Move 3", "Move 4"], [5, 5, 5, 5]),
  "arts-meter:1": plot("bars", "Accents over eight beats", "relative loudness", ["1","2","3","4","5","6","7","8"], [3,1,3,1,3,1,3,1]),
  "math-count-and-compare:1": plot("bars", "Two rows of counters", "counters", ["Red","Blue"], [6,4]),
  "math-addition-within-twenty:0": plot("bars", "Reading log", "pages", ["Before lunch","After lunch"], [8,7]),
  "math-equal-groups:0": plot("bars", "Chalk in four boxes", "sticks", ["A","B","C","D"], [3,3,3,3]),
  "math-multiplication-arrays:0": plot("bars", "Tile rows", "squares", ["Row 1","Row 2","Row 3"], [5,5,5]),
  "math-add-like-fractions:0": plot("bars", "Two oil measures", "eighths of a cup", ["First","Second"], [2,3]),
  "math-linear-graphs:2": plot("line", "Bike rental bill", "$", ["0 h","1 h","2 h","3 h"], [4,7,10,13]),
  "math-linear-systems:0": plot("line", "First fare · compare with 1 + 4x", "$", ["0 mi","1 mi","2 mi","3 mi"], [5,7,9,11]),
  "math-probability:2": plot("bars", "Bag before the first draw", "marbles", ["Red","Black"], [4,2]),
  "math-limits:1": plot("bars", "Approaching x = 1", "limiting height", ["From left","From right"], [3,5]),
  "science-weather-records:2": plot("bars", "Rain over three days", "mm", ["Day 1","Day 2","Day 3"], [0,4,2]),
  "science-repeated-measurements:0": plot("bars", "One block, three measurements", "cm", ["Trial 1","Trial 2","Trial 3"], [10,11,10]),
  "science-reactions:0": plot("bars", "Reactants before mixing", "g", ["A","B"], [10,6]),
  "science-populations:0": plot("bars", "Population changes", "individuals", ["Births","Deaths"], [12,5]),
  "engineering-tradeoffs:0": plot("bars", "Pack mass", "kg", ["A · $8","B · $12"], [4,2]),
  "engineering-test:0": plot("bars", "Time to process 2 L", "seconds", ["Trial A","Trial B"], [52,65]),
  "engineering-optimization:2": plot("bars", "Frame strength by mass", "kN", ["4 kg","3 kg","5 kg","6 kg"], [16,13,17,20]),
  "arts-repeat-shapes:2": print("Alternating stamps", ["triangle","circle","triangle"]),
  "arts-patterning:1": { kind: "motif", title: "Tile border", axis: "tile", points:
    ["#383449","#D9D4CB","#D9D4CB","#383449"].map((color, i) => ({ label: "Tile " + (i+1), color, shape: "square", value: 2 })) },
  "arts-value-contrast:2": { kind: "palette", title: "Quiet background study", axis: "lightness / 100", points: [
    { label: "Charcoal", color: "#151515", value: 8 }, { label: "Medium gray", color: "#707070", value: 44 },
    { label: "Soft gray", color: "#858585", value: 52 }, { label: "White", color: "#FFFFFF", value: 100 }] },
  "math-count-and-compare:0": plot("bars", "Beads on each tray", "beads", ["Tray A","Tray B","Tray C"], [3,5,4]),
  "math-linear-graphs:0": plot("line", "Filling the tank", "L", ["0 min","1 min","2 min"], [2,5,8]),
  "math-linear-graphs:1": plot("line", "Candle height", "cm", ["0 h","1 h","2 h"], [12,10,8]),
  "math-quadratics:0": plot("line", "Height of the ball", "m", ["0 s","1 s","2 s","3 s","4 s"], [0,3,4,3,0]),
  "math-probability:0": plot("bars", "Tiles in the bag", "tiles", ["Green","Gold","Blue"], [2,3,5]),
  "science-weather-records:0": plot("bars", "Outdoor temperature", "°C", ["Mon","Tue","Wed"], [12,16,14]),
  "science-evidence:0": plot("bars", "Dissolved oxygen", "mg/L", ["Spot 1","Spot 2","Spot 3"], [7,4,6]),
  "science-forces:0": plot("bars", "Carts under the same 12 N force", "kg", ["Cart A","Cart B","Cart C"], [2,4,6]),
  "science-kinetics:0": plot("line", "Product formed", "mmol", ["10 s","20 s","30 s"], [3,7,9]),
  "engineering-optimization:0": plot("bars", "Load capacity by price", "kg", ["A · $8","B · $10","C · $12"], [6,9,11]),
  "arts-repeat-shapes:0": print("Border study", ["circle","square","circle","square"]),
  "arts-patterning:0": print("Woven repeat", ["circle","circle","triangle","circle","circle","triangle"]),
  "arts-rhythm:0": print("Rhythm in scale", ["circle","circle","circle","circle"], [1,3,1,3]),
  "arts-value-contrast:0": { kind: "palette", title: "Value study", axis: "lightness / 100", points: [
    { label: "Slate", value: 15, color: "#262626" }, { label: "Gray", value: 50, color: "#808080" },
    { label: "Mist", value: 90, color: "#E6E6E6" },
  ] },
  "arts-color-mixture:1": { kind: "palette", title: "Blue tint study", axis: "swatch", points: [
    { label: "Cobalt", value: 1, color: "#2853AC" }, { label: "Cornflower", value: 2, color: "#7897CA" },
    { label: "Ice blue", value: 3, color: "#B9CAE6" },
  ] },
  "arts-composition:0": { kind: "composition", title: "Focal point study", axis: "relative size", points: [
    { label: "Circle", shape: "circle", value: 4, color: "#31345C" }, { label: "Square", shape: "square", value: 1, color: "#C4B5D7" },
    { label: "Triangle", shape: "triangle", value: 1, color: "#BCCDD7" }, { label: "Small circle", shape: "circle", value: 1, color: "#D0C5BC" },
  ] },
};
export function exhibitFor(slug: string, index: number) { return exhibits[slug + ":" + index]; }
