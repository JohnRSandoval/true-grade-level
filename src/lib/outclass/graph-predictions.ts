import { algebraPredictions } from "./graph-predictions-algebra";
import { geometryPredictions } from "./graph-predictions-geometry";
import { stemPredictions } from "./graph-predictions-stem";

// Only authored graphs have a matched follow-up. Never ask a model to set
// the answer key for a prediction or infer it from an unrelated curve.
export type GraphPrediction = {
  prompt: string;
  unit: string;
  answer: number;
  hint: string;
  explanation: string;
};

const predictions: Record<string, GraphPrediction> = {
  ...algebraPredictions, ...geometryPredictions, ...stemPredictions,
};

export function graphPrediction(slug: string): GraphPrediction | undefined {
  if (Object.hasOwn(predictions, slug)) return predictions[slug];
}
