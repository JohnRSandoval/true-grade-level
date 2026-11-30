export type DomainId =
  | "quantitative_math"
  | "systems_and_cs"
  | "verbal_and_rhetoric"
  | "scientific_reasoning";

export type TierId = "middle_school" | "high_school" | "college";

export type DiagnosticMode = "sprint_12" | "deep_48";

export interface DomainMeta {
  id: DomainId;
  label: string;
  shortLabel: string;
  axisAngleDeg: number;
  accentHex: string;
}

export const DOMAIN_ORDER: DomainId[] = [
  "quantitative_math",
  "systems_and_cs",
  "verbal_and_rhetoric",
  "scientific_reasoning",
];

export const DOMAIN_META: Record<DomainId, DomainMeta> = {
  quantitative_math: {
    id: "quantitative_math",
    label: "Quantitative Math",
    shortLabel: "Quant Math",
    axisAngleDeg: -90,
    accentHex: "#2563EB",
  },
  systems_and_cs: {
    id: "systems_and_cs",
    label: "Systems & CS",
    shortLabel: "Systems & CS",
    axisAngleDeg: 0,
    accentHex: "#1E3A8A",
  },
  verbal_and_rhetoric: {
    id: "verbal_and_rhetoric",
    label: "Verbal & Rhetoric",
    shortLabel: "Verbal",
    axisAngleDeg: 90,
    accentHex: "#059669",
  },
  scientific_reasoning: {
    id: "scientific_reasoning",
    label: "Scientific & Pattern Reasoning",
    shortLabel: "Scientific",
    axisAngleDeg: 180,
    accentHex: "#0F766E",
  },
};
