import rawBank from "@/data/questions.json";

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

export interface CalibratedQuestion {
  id: string;
  domain: DomainId;
  tier: TierId;
  gradeEquivalent: string;
  subSkill: string;
  irtDifficulty: number;
  irtDiscrimination: number;
  targetSeconds: number;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  transferHook: string;
}

export interface AdaptiveConfig {
  sprintItemsPerDomain: number;
  startingDifficulty: number;
  stepUpOnCorrect: number;
  stepDownOnIncorrect: number;
  domains: Array<{ id: DomainId; label: string }>;
}

export interface QuestionBank {
  schemaVersion: string;
  title: string;
  description: string;
  adaptiveConfig: AdaptiveConfig;
  questions: CalibratedQuestion[];
}

export const QUESTION_BANK = rawBank as unknown as QuestionBank;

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

export const ALL_QUESTIONS: CalibratedQuestion[] = QUESTION_BANK.questions;

export const QUESTION_BY_ID: Record<string, CalibratedQuestion> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q]),
);

export const QUESTIONS_BY_DOMAIN: Record<DomainId, CalibratedQuestion[]> = {
  quantitative_math: ALL_QUESTIONS.filter((q) => q.domain === "quantitative_math").sort(
    (a, b) => a.irtDifficulty - b.irtDifficulty,
  ),
  systems_and_cs: ALL_QUESTIONS.filter((q) => q.domain === "systems_and_cs").sort(
    (a, b) => a.irtDifficulty - b.irtDifficulty,
  ),
  verbal_and_rhetoric: ALL_QUESTIONS.filter((q) => q.domain === "verbal_and_rhetoric").sort(
    (a, b) => a.irtDifficulty - b.irtDifficulty,
  ),
  scientific_reasoning: ALL_QUESTIONS.filter(
    (q) => q.domain === "scientific_reasoning",
  ).sort((a, b) => a.irtDifficulty - b.irtDifficulty),
};

export function getTierLabel(tier: TierId): string {
  switch (tier) {
    case "middle_school":
      return "Middle School";
    case "high_school":
      return "High School";
    case "college":
      return "College";
  }
}
