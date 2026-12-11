import { createClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createOutclassAdminClient } from "../admin";
import { choiceQuality } from "../choice-quality";
import { balancedLesson, interactiveVisualSchema, type Question } from "../generation/schemas";
import { generateLesson } from "../generation/service";
import { seededLesson } from "../generation/fallback";
import { learnerSkillStates } from "../skill-evidence";
import { starterPracticeSteps } from "../skill-practice-steps";
import { studyExhibitSchema } from "../study-exhibits";
import type { Database, OutclassSkillNode } from "../types";
import { challengeFor } from "./challenges";
import { guidedProbeSchema, lessonSubmissionSchema, runStateSchema, type LessonSubmission } from "./contract";
import type { LessonRunRow } from "./database";
import { adaptPractice, bridgeActivity, bridgeChoice, currentLab, currentPractice, guidedPractice, nextBridgeActivity } from "./guided";
import { checkNumberAnswer, numberUnit } from "./numbers";
import { openLessonRun, showLessonRun, submitLessonRun } from "./service";

vi.mock("server-only", () => ({}));
vi.mock("../admin", () => ({ createOutclassAdminClient: vi.fn() }));
vi.mock("../generation/provider", () => ({ createGenerationProvider: () => null }));
vi.mock("../generation/service", () => ({ generateLesson: vi.fn() }));
afterEach(() => { vi.resetAllMocks(); });

const source = { id: "src", title: "Unit rates", slug: "math-ratios", subject_id: "math", grade_equivalent: 7 } as OutclassSkillNode;
const target = { id: "dst", title: "Linear graphs", slug: "math-linear-graphs", subject_id: "math", grade_equivalent: 8,
  prerequisite_ids: ["src", "slope", "ahead"] } as OutclassSkillNode;
const anchor: Question = {
  prompt: "What is the price of one pen if five cost $10?", options: ["$2", "$5", "$10", "$15"], correctIndex: 0,
  explanation: "Divide ten by five to get two.", estimatedSeconds: 30, transferHook: "Find one unit.",
};
const transfer: Question = { ...anchor, prompt: "What is the slope of y = 4x + 5?", options: ["4", "5", "9", "1"],
  explanation: "A unit step across moves four units up." };
const widget = "visual_bridge";
const route = { widget, sourceId: source.id, targetId: target.id } as const;
const lesson = seededLesson(source, target, anchor, transfer, "Compare the rate to the slope.", widget)!;
const runId = "2bea9869-b27f-4e3e-b594-62a75adb4db6";

describe("adaptive lessons", () => {
  it("keeps assigned prompts out of new practice, delays a previous miss, and stretches after success", () => {
    const regular = guidedPractice(source.slug, target.slug, lesson, { variant: 0 });
    const missed = regular.lead.at(-1)!.prompt;
    const guided = guidedPractice(source.slug, target.slug, lesson, {
      needsSupport: true, foundation: "math-slope", missedPrompts: [missed], variant: 0,
    });
    expect(guided.lead.map(probe => probe.role)).toEqual(["warmup", "foundation", "prediction"]);
    expect(guided.lead.at(-1)?.prompt).not.toBe(missed);
    expect(guided.apply[1]).toMatchObject({ role: "application", prompt: missed });
    const extended = adaptPractice(3, { ...guided, cursor: 1 }, true, lesson)!;
    expect(extended.apply.at(-1)).toEqual(guided.plan!.stretch);
    const prompts = [anchor.prompt, transfer.prompt, ...extended.lead.map(q => q.prompt),
      ...extended.apply.flatMap(q => "prompt" in q ? [q.prompt] : [])];
    expect(new Set(prompts).size).toBe(prompts.length);
  });

  it("inserts a prerequisite only after a missed prediction and resumes each saved step", () => {
    let guided = guidedPractice(source.slug, target.slug, lesson, { foundation: "math-slope", variant: 0 });
    expect(bridgeActivity(1, guided).total).toBe(9);
    let stage = 1;
    const visited: string[] = [];
    while (stage < 5 && visited.length < 20) {
      guided = runStateSchema.parse(JSON.parse(JSON.stringify({ guided }))).guided!;
      const activity = bridgeActivity(stage, guided);
      expect(activity.number).toBe(visited.length + 1);
      visited.push(activity.title);
      const lab = currentLab(stage, guided);
      if (lab) expect(interactiveVisualSchema.parse(lab.widget)).toEqual(lab.widget);
      const next = nextBridgeActivity(stage, adaptPractice(stage, guided, !bridgeChoice(lesson, stage, runId, guided), lesson));
      stage = next.stage;
      guided = next.guided!;
    }
    expect(visited).toHaveLength(13);
    expect(visited.indexOf("Check a building block")).toBe(visited.indexOf("Make a prediction") + 1);
    expect(visited.slice(-3)).toEqual(["Transfer challenge 1", "Trace the solution", "Transfer challenge 2"]);
    expect(stage).toBe(5);
  });

  it("checks the generated challenge variants and their exhibits", () => {
    for (const slug of Object.keys(starterPracticeSteps)) {
      for (let variant = 0; variant < 4; variant++) {
        const challenge = challengeFor(slug, variant);
        if (!challenge) continue;
        expect(guidedProbeSchema.parse(challenge)).toEqual(challenge);
        expect(new Set(challenge.options).size, slug).toBe(4);
        expect(choiceQuality(challenge.options, challenge.correctIndex), slug).toBeGreaterThanOrEqual(0.5);
        for (const [i, option] of challenge.options.entries()) {
          const duplicates = challenge.options.slice(i + 1).filter(other => checkNumberAnswer(option, other));
          expect(duplicates, slug).toEqual([]);
        }
        if (challenge.exhibit) expect(studyExhibitSchema.parse(challenge.exhibit)).toEqual(challenge.exhibit);
      }
    }
  });

  it("substitutes balanced checks and keeps the transfer solution out of the fallback workshop", () => {
    const giveaway = { ...anchor, options: ["This must be true because the author made a deliberate choice.", "Green.", "Gold.", "Blue."] };
    const result = seededLesson(source, { ...target, slug: "reading-perspective", subject_id: "reading" },
      giveaway, transfer, "Compare points of view.", widget)!;
    expect(balancedLesson(result)).toBe(true);
    expect(result.anchor.prompt).not.toBe(anchor.prompt);
    expect(JSON.stringify(result.bridge)).not.toContain(transfer.explanation);
  });
});

describe("solve before choosing", () => {
  it("accepts equivalent exact values and distinguishes units, rounding and form questions", () => {
    expect(checkNumberAnswer(" 2 / 4 ", "0.5 m")).toBe(true);
    expect(checkNumberAnswer("−.5", "-1/2")).toBe(true);
    expect(checkNumberAnswer("1.500", "$1.50")).toBe(true);
    expect(checkNumberAnswer("0.333333333333333333333", "1/3")).toBe(false);
    expect(numberUnit("How far?", ["2 km", "4 km", "5 km", "6 km"])).toBe("km");
    expect(numberUnit("How far?", ["2 km", "4 m", "5 km", "6 km"])).toBeUndefined();
    expect(numberUnit("What is the simplest fraction?", ["1/2", "3/5", "4/9", "5/8"])).toBeUndefined();
    expect(numberUnit("Which amount is greater?", ["4", "1", "2", "3"])).toBeUndefined();
    expect(numberUnit("What amount?", ["1/2", "0.5", "1", "2"])).toBeUndefined();
    for (const value of ["", " ", "1/0", "1e3", "Infinity", "2+4", "3/4/2", "1".repeat(33)]) {
      expect(lessonSubmissionSchema.safeParse({ kind: "number", value }).success).toBe(false);
    }
  });
});

// Go through the actual PostgREST client, with a transport scoped to a single test learner.
function storage() {
  let row: LessonRunRow | undefined;
  let finishCount = 0;
  const learner = "learner";
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input)), table = url.pathname.split("/").at(-1);
    const filters = Object.fromEntries(url.searchParams);
    const args = init?.body ? JSON.parse(String(init.body)) : {};
    const now = "2026-01-01T00:00:00Z";
    switch (table) {
      case "outclass_take_generation_request": return Response.json(true);
      case "outclass_profiles": return Response.json([{ xp: 30, current_grade: 8 }]);
      case "outclass_skill_nodes":
        if (filters.grade_equivalent) {
          expect(filters.grade_equivalent).toBe("lte.8");
          return Response.json([source, { id: "slope", slug: "math-slope", grade_equivalent: 7.5 }]);
        }
        return Response.json([source, target]);
      case "outclass_user_skill_states":
        return Response.json(row?.stage === 5
          ? [{ skill_node_id: "dst", status: "mastered", mastery_prob: 0.98, updated_at: now }]
          : [{ skill_node_id: "src", status: "mastered" }, { skill_node_id: "slope", status: "gap" }]);
      case "outclass_progress_events":
        return Response.json([{ kind: "lesson", event_key: "lesson:" + runId, occurred_at: now }]);
      case "outclass_lesson_runs":
        if (init?.method === "POST") {
          row = { ...args, id: runId, stage: 1, version: 0 };
          return Response.json(row);
        }
        expect(filters.user_id).toBe("eq." + learner);
        if (filters.select.includes("results:")) {
          expect(filters.id).toBe("in.(" + runId + ")");
          expect(filters.stage).toBe("eq.5");
          expect(filters.select).not.toContain("expectedResponse");
          return Response.json([{ id: runId, target_node_id: "dst", results: [false, true], first: lesson.transfer[0].prompt }]);
        }
        if (init?.method === "PATCH") {
          expect(filters.version).toBe("eq." + row?.version);
          row = { ...row, ...args };
          return Response.json(row);
        }
        return Response.json(row ? [row] : []);
      case "outclass_finish_lesson": {
        expect(args.expected_version).toBe(row?.version);
        expect(args.passed).toBe(true);
        const state = runStateSchema.parse(row!.state_json);
        expect(state.transfer_results).toEqual([false]);
        row = { ...row!, stage: 5, version: row!.version + 1,
          state_json: { ...state, mastery_status: "mastered", mastery_prob: 0.98, transfer_results: [false, true] } };
        finishCount++;
        return Response.json(true);
      }
      default: throw new Error("Unexpected test request to " + table);
    }
  });
  const db = createClient<Database>("https://outclass.test", "test-key", {
    global: { fetch }, auth: { persistSession: false, autoRefreshToken: false },
  });
  vi.mocked(createOutclassAdminClient).mockReturnValue(db);
  vi.mocked(generateLesson).mockResolvedValue({ lesson, id: "lesson", source: "fallback" });
  return { db, learner, finishes: () => finishCount };
}

it("persists adaptive branches, validates each action, and keeps the missed transfer visible after completion", async () => {
  const { db, learner, finishes } = storage();
  let row = await openLessonRun(db, learner, route, false);
  let typed = false, repaired = false;
  const submit = (submission: LessonSubmission) => submitLessonRun(db, learner, route, runId, row.version, submission);
  expect(runStateSchema.parse(row.state_json).guided?.lead[1].role).toBe("foundation");
  await expect(submit({ kind: "number", value: "2" })).rejects.toMatchObject({ status: 400 });
  while (row.stage < 5 && row.version < 20) {
    const view = await showLessonRun(db, learner, row);
    expect(view.activity.number).toBe(row.version + 1);
    expect(JSON.stringify(view.step)).not.toContain("correctIndex");
    const { guided } = runStateSchema.parse(row.state_json);
    const choice = bridgeChoice(lesson, row.stage, runId, guided);
    if (choice) {
      const firstTransfer = row.stage === 3 && !currentPractice(row.stage, guided);
      if (choice.publicChoice.numberUnit !== undefined && !typed) {
        const value = choice.publicChoice.options[choice.correct].replace(choice.publicChoice.numberUnit, "").trim();
        row = (await submit({ kind: "number", value })).run;
        expect(runStateSchema.parse(row.state_json).feedback?.correct).toBe(true);
        typed = true;
      } else {
        row = (await submit({ kind: "choice", index: (choice.correct + Number(firstTransfer)) % 4 })).run;
      }
    } else {
      if (view.step.kind !== "visual_bridge") throw new Error("Expected a workshop");
      const ids = view.step.pairs.map(pair => pair.id);
      if (row.stage !== 2) {
        expect([...(view.step.puzzleOrder ?? [])].sort()).toEqual(ids);
        expect(view.step.puzzleOrder).not.toEqual(ids);
        expect((await showLessonRun(db, learner, row)).step).toEqual(view.step);
        const wrong = await submit({ kind: "visual", mapping: [...ids].reverse(), visited: ids });
        expect(wrong.feedback).toMatchObject({ correct: false, message: expect.stringContaining("step 1") });
        expect(wrong.run.version).toBe(row.version);
      }
      const failed = await submit({ kind: "visual", mapping: ids, visited: ids.slice(1) });
      expect(failed.feedback?.correct).toBe(false);
      expect(failed.run.version).toBe(row.version);
      if (row.stage === 4) {
        expect(finishes()).toBe(0);
        repaired = true;
      }
      row = (await submit({ kind: "visual", mapping: ids, visited: ids })).run;
    }
  }
  expect(typed && repaired).toBe(true);
  expect((await submit({ kind: "choice", index: 0 })).stale).toBe(true);
  expect(finishes()).toBe(1);
  const final = await showLessonRun(db, learner, row);
  expect(final.step).toMatchObject({ kind: "complete", mastered: false, transferResults: [false, true] });
  expect((await learnerSkillStates(db, learner)).data?.[0]).toMatchObject({ status: "gap", missedPrompts: [transfer.prompt] });
  expect((await openLessonRun(db, learner, route, false)).stage).toBe(5);
  const retry = await openLessonRun(db, learner, route, true);
  expect(retry.stage).toBe(1);
  expect(runStateSchema.parse(retry.state_json).guided?.plan?.variant)
    .not.toBe(runStateSchema.parse(row.state_json).guided?.plan?.variant);
  expect(finishes()).toBe(1);
});
