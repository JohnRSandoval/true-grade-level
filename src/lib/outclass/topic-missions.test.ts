import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { choiceQuality } from "./choice-quality";
import type { DashboardNode } from "./dashboard";
import { skillCases } from "./skill-cases";
import { skillCheckCompanions } from "./skill-check-companions";
import { topicActivity } from "./topic-activity";
import { topicGame, topicGamePreview, topicRetryRounds } from "./topic-games";
import { artsMissions } from "./topic-games-arts";
import { literacyMissions } from "./topic-games-literacy";
import { mathMissions } from "./topic-games-math";
import { scienceMissions } from "./topic-games-science";

vi.mock("server-only", () => ({}));

const missions = { ...artsMissions, ...literacyMissions, ...mathMissions, ...scienceMissions };
const catalog = [...readFileSync("supabase/seed_outclass.sql", "utf8")
  .matchAll(/^  \('([a-z]+)', '([a-z0-9-]+)', '(.+)', 'middle_school', ([.\d]+),/gm)]
  .map(([, subject, slug, title, grade]): DashboardNode => ({
    id: slug, slug, title, subject_id: subject as DashboardNode["subject_id"], tier: "middle_school",
    grade_equivalent: Number(grade), prerequisite_ids: [], irt_difficulty: 0, status: "unmapped", masteryProbability: 0,
  }));

it("can launch every middle school topic straight from its advertised game without a provider", async () => {
  expect(new Set(catalog.map(n => n.subject_id)).size).toBe(6);
  const provider = vi.fn();
  const titles = new Set<string>();
  for (const node of catalog) {
    const preview = topicGamePreview(node.slug);
    const reply = await topicActivity(node, "game", [], provider, new AbortController().signal);
    expect(reply.activity.kind).toBe("game");
    if (reply.activity.kind !== "game") throw new Error(node.slug);
    const { title, rounds } = reply.activity;
    expect(preview).toStrictEqual({ title, rounds: rounds.length });
    expect(rounds).toHaveLength(3);
    expect(reply.retryRounds).toHaveLength(rounds.length);
    titles.add(title.toLowerCase());
  }
  expect(titles.size).toBe(catalog.length);
  expect(provider).not.toHaveBeenCalled();
  for (const slug of ["", "constructor", "__proto__", "reading-theme-extra"]) {
    expect(topicGamePreview(slug)).toBeUndefined();
  }
});

it("uses original prompts, distinct transfer questions and balanced answers after shuffling", () => {
  const bank = readFileSync("supabase/seed_outclass_items.sql", "utf8");
  const prompts = new Set<string>();
  for (const [slug, source] of Object.entries(missions)) {
    expect(catalog.some(node => node.slug === slug), slug).toBe(true);
    const game = topicGame(slug)!;
    const retry = topicRetryRounds(slug, game)!;
    const authored = [...source.rounds, ...source.retries];
    for (const [index, round] of [...game.rounds, ...retry].entries()) {
      const { prompt, options, explanation, correctIndex } = round;
      const [original, answer, ...rest] = authored[index];
      expect(prompt).toBe(original);
      expect(explanation).toBe(rest[3]);
      expect(new Set(options)).toEqual(new Set([answer, ...rest.slice(0, 3)]));
      expect(options[correctIndex]).toBe(answer);
      expect(choiceQuality(options, correctIndex), prompt).toBeGreaterThanOrEqual(0.85);
      if (index >= 3) expect(answer).not.toBe(source.rounds[index - 3][1]);
      expect(prompts.has(prompt), prompt).toBe(false);
      prompts.add(prompt);
      expect(bank).not.toContain(prompt.replaceAll("'", "''"));
      expect(skillCases[slug]?.map(([question]) => question)).not.toContain(prompt);
      expect(skillCheckCompanions[slug]?.[0]).not.toBe(prompt);
    }
  }
});
