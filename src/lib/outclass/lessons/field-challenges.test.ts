import { describe, expect, it } from "vitest";
import { choiceQuality } from "../choice-quality";
import { seededLesson } from "../generation/fallback";
import type { Question } from "../generation/schemas";
import { promptKey } from "../option-order";
import { skillCases } from "../skill-cases";
import { skillCheckCompanions } from "../skill-check-companions";
import { starterPracticeSteps } from "../skill-practice-steps";
import { studyExhibitSchema } from "../study-exhibits";
import type { OutclassSkillNode } from "../types";
import { challengeFor } from "./challenges";
import { fieldChallenge } from "./field-challenges";
import { adaptPractice, bridgeChoice, guidedPractice } from "./guided";
import { numberUnit } from "./numbers";

const slugs = Object.keys(starterPracticeSteps).filter(slug => fieldChallenge(slug, 0));
const variants = [0, 1, 2, 3];

describe("subject challenges", () => {
  it("delivers distinct scenarios, answer keys and valid exhibits without repeating practice cards", () => {
    const seen = new Set<string>();
    let exhibits = 0, numeric = 0;
    for (const slug of slugs) {
      const keys = new Set<string>();
      const existing = [...(skillCases[slug] ?? []), skillCheckCompanions[slug]!].map(q => promptKey(q[0]));
      for (const i of variants) {
        const q = challengeFor(slug, i)!;
        const stem = promptKey(q.prompt);
        expect(seen.has(stem), slug).toBe(false);
        expect(existing, slug).not.toContain(stem);
        seen.add(stem);
        keys.add(q.options[q.correctIndex]);
        expect(choiceQuality(q.options, q.correctIndex), slug).toBeGreaterThanOrEqual(0.5);
        expect(q.hints?.join(" ")).not.toContain(q.explanation);
        if (numberUnit(q.prompt, q.options) !== undefined) numeric++;
        if (q.exhibit) {
          const exhibit = studyExhibitSchema.parse(q.exhibit);
          expect(exhibit.points.every(p => p.value >= 0)).toBe(true);
          expect(new Set(exhibit.points.map(p => p.label)).size).toBe(exhibit.points.length);
          exhibits++;
        }
      }
      expect(keys.size, slug).toBeGreaterThan(1);
    }
    expect(slugs.length).toBeGreaterThanOrEqual(62);
    expect(exhibits).toBeGreaterThanOrEqual(136);
    expect(numeric).toBeGreaterThanOrEqual(48);
  });

  it("selects these challenges after a successful application and keeps grading metadata private", () => {
    const anchor: Question = { prompt: "Starter example", options: ["A", "B", "C", "D"], correctIndex: 0,
      explanation: "The starter skill applies.", estimatedSeconds: 20, transferHook: "Look for a shared skill." };
    const source = { title: "Ratios", slug: "math-ratios" } as OutclassSkillNode;
    for (const slug of slugs) {
      const target = { title: slug, slug, subject_id: slug.split("-")[0] } as OutclassSkillNode;
      const lesson = seededLesson(source, target, anchor, { ...anchor, prompt: "Fresh transfer" }, "Make the connection.", "visual_bridge")!;
      const plan = guidedPractice(source.slug, slug, lesson, { variant: 1 });
      const guided = adaptPractice(3, plan, true, lesson)!;
      const challenge = challengeFor(slug, 1)!;
      const result = bridgeChoice(lesson, 3, "saved-run", { ...guided, cursor: guided.apply.length - 1 })!;
      expect(result.publicChoice.prompt, slug).toBe(challenge.prompt);
      expect(result.publicChoice.options[result.correct]).toBe(challenge.options[challenge.correctIndex]);
      expect(result.publicChoice).not.toHaveProperty("correctIndex");
      expect(result.publicChoice).not.toHaveProperty("explanation");
    }
  });

  it("checks graph answers against the displayed observations for every variant", () => {
    for (const i of variants) {
      const slope = challengeFor("science-kinetics", i)!;
      const values = slope.exhibit!.points.map(p => p.value);
      const rises = values.slice(1).map((v, index) => v - values[index]);
      expect(slope.correctIndex).toBe(rises.indexOf(Math.max(...rises)));
      const pulses = challengeFor("arts-interactive-systems", i)!;
      const y = pulses.exhibit!.points.map(p => p.value);
      const threshold = i + 5;
      const crossings = y.filter((height, j) => height > threshold && (y[j - 1] ?? 0) <= threshold);
      expect(Number(pulses.options[pulses.correctIndex])).toBe(crossings.length);
      const shelf = challengeFor("engineering-material-choices", i)!;
      const eligible = shelf.exhibit!.points.filter(p => p.value >= i + 3);
      const mass = (label: string) => Number(label.split(" ")[2]);
      expect(eligible.sort((a,b) => mass(a.label) - mass(b.label))[0].label[0]).toBe(shelf.options[shelf.correctIndex]);
    }
  });
});
