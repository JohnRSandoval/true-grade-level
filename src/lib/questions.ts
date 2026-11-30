import rawBank from "@/data/questions.json";

import type { DomainId, TierId } from "./domains";
export { DOMAIN_META, DOMAIN_ORDER } from "./domains";
export type { DiagnosticMode, DomainId, TierId } from "./domains";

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
