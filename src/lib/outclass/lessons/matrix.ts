export type Point = [number, number];
export type Matrix = [Point, Point];

export const stretch: Matrix = [[2, 0], [0, 3]];
export const missions: [Point, Point] = [[2, 1], [-1, 2]];

export function transform(matrix: Matrix, [x, y]: Point): Point {
  return [matrix[0][0] * x + matrix[0][1] * y, matrix[1][0] * x + matrix[1][1] * y];
}

export function samePoint(a: Point, b: Point) { return a[0] === b[0] && a[1] === b[1]; }

export function passesMatrix(points: Point[]) {
  return points.length === missions.length &&
    missions.every((input, index) => samePoint(transform(stretch, input), points[index]));
}

export function readPoint(text: string): Point | null {
  const match = /^\s*[(\[]\s*(-?\d{1,2})\s*,\s*(-?\d{1,2})\s*[)\]]\s*$/.exec(text.replaceAll("−", "-"));
  return match ? [Number(match[1]), Number(match[2])] : null;
}

// Only attach the plot when the prompt describes a specific 2D input, and
// every answer can be plotted. No answer key is needed to draw a prediction.
export function matrixProblem(question: { prompt: string; options: readonly string[]; mentalMathOnly?: boolean }) {
  if (question.mentalMathOnly || question.options.length < 2) return;
  const prompt = question.prompt.replaceAll("−", "-");
  if (!/\b(matrix|linear (?:map|transformation))\b/i.test(prompt)) return;
  const choices = question.options.map(readPoint);
  if (!choices.every((option): option is Point => option !== null)) return;
  const vectors = Array.from(prompt.matchAll(/[(\[]\s*-?\d{1,2}\s*,\s*-?\d{1,2}\s*[)\]]/g), m => readPoint(m[0])!);
  let input: Point, matrix: Matrix;
  if (vectors.length === 3 && /rows\b/i.test(prompt) && /\b(column|vector|point|maps|transform|acts on)\b/i.test(prompt)) {
    matrix = [vectors[0], vectors[1]];
    input = vectors[2];
  } else if (vectors.length === 5 && samePoint(vectors[0], [1, 0]) && samePoint(vectors[2], [0, 1])
    && /\bsends\b/i.test(prompt)) {
    matrix = [[vectors[1][0], vectors[3][0]], [vectors[1][1], vectors[3][1]]];
    input = vectors[4];
  } else if (vectors.length === 1 && /doubles horizontal coordinates and leaves vertical ones fixed/i.test(prompt)) {
    matrix = [[2, 0], [0, 1]];
    input = vectors[0];
  } else return;
  if (!choices.some(choice => samePoint(choice, transform(matrix, input)))) return;
  const magnitude = Math.max(...[...input, ...choices.flat()].map(Math.abs));
  const extent = magnitude <= 8 ? Math.max(4, magnitude + 1) : Math.ceil(magnitude / 5) * 5;
  return { input, matrix, choices, extent };
}
