import { describe, expect, it } from "vitest";
import { bridgeActivity, bridgeChoice, guidedPractice, nextBridgeActivity } from "./guided";
import { seededLesson } from "../generation/fallback";
import { codeSandboxSchema, domainSandboxSchema, interactiveVisualSchema, isUsableLesson, visualBridgeSchema, type Question } from "../generation/schemas";
import { seededSandbox, seededVisual } from "../generation/simulations";
import { readTransferChoice } from "../generation/transfer-choice";
import type { OutclassSkillNode } from "../types";
import { passesAnalogy, visualPairs } from "./checks";
import { lessonRouteId, readLessonRouteId } from "./route-id";
import { evaluateSandboxExpression, gradeSandbox, makeSandbox, sandboxSnippet, sandboxTrace } from "./sandbox";

describe("Outclass lesson launch and transfer", () => {
  const first = "169f728b-be17-43ac-b8e0-302f0d775a54";
  const second = "2578742e-dbf1-4229-837b-ed1076be4ddc";
  const source = { id: first, title: "Recognize patterns" } as OutclassSkillNode;
  const target = { id: second, slug: "math-ratios", title: "Compare quantities", subject_id: "math" } as OutclassSkillNode;
  const question: Question = {
    prompt: "Which value is larger?", options: ["One", "Four", "Three", "Two"], correctIndex: 1,
    explanation: "Four exceeds the other values.", transferHook: "Use a number line.", estimatedSeconds: 20,
  };
  const lesson = seededLesson(source, target, question, question, "Compare the value at the end of each pattern.", "visual_bridge")!;

  it("plays seven distinct activities with stable grading and keeps old runs on their saved four-stage path", () => {
    let stage = 1;
    let guided = guidedPractice("arts-color-mixture", "math-linear-graphs", lesson);
    const seen: string[] = [];
    const stages: number[] = [];
    for (let index = 1; index <= 7; index++) {
      expect(bridgeActivity(stage, guided)).toMatchObject({ number: index, total: 7 });
      stages.push(stage);
      const choice = bridgeChoice(lesson, stage, "stable-run", guided);
      if (choice) {
        expect(choice.publicChoice.options[choice.correct]).toBeTruthy();
        expect(bridgeChoice(lesson, stage, "stable-run", JSON.parse(JSON.stringify(guided)))).toEqual(choice);
        expect(choice.publicChoice).not.toHaveProperty("correct");
        seen.push(choice.publicChoice.prompt);
      }
      const next = nextBridgeActivity(stage, guided);
      stage = next.stage;
      guided = next.guided!;
    }
    expect(stages).toEqual([1,1,1,2,3,3,4]);
    expect(new Set(seen).size).toBeGreaterThanOrEqual(5);
    expect(stage).toBe(5);
    expect(nextBridgeActivity(1, undefined).stage).toBe(2);
    expect(bridgeActivity(4, undefined)).toMatchObject({total:4,number:4});
    expect(bridgeChoice(lesson, 1, "old-run", undefined)?.publicChoice.options).toEqual(lesson.anchor.options);
  });

  it("validates stable links and different skill IDs", () => {
    expect(readLessonRouteId(lessonRouteId(first, second, "visual_bridge"))).toEqual({
      sourceId: first, targetId: second, widget: "visual_bridge",
    });
    expect(readLessonRouteId(lessonRouteId(first, first, "code_sandbox"))).toBeNull();
    expect(readLessonRouteId(first + "~" + second + "~other")).toBeNull();
  });

  it("requires all analogy matches and visits every checkpoint", () => {
    const widget = visualBridgeSchema.parse(lesson.bridge.widget);
    expect(visualPairs(widget).map(point => point.value)).toEqual([0, 2, 4]);
    expect(passesAnalogy(widget, [0, 1, 2], [2, 1, 0])).toBe(true);
    expect(passesAnalogy(widget, [1, 0, 2], [2, 1, 0])).toBe(false);
    expect(passesAnalogy(widget, [0, 1, 2], [0, 1])).toBe(false);
  });

  it("uses two distinct seeded multiple-choice questions with their own options", () => {
    expect(readTransferChoice(lesson.transfer[0])).toMatchObject({
      prompt: question.prompt, options: question.options, correctIndex: question.correctIndex,
    });
    const transfer = readTransferChoice(lesson.transfer[1])!;
    expect(transfer.prompt).not.toBe(question.prompt);
    const [key, reasoning] = lesson.transfer[1].expectedResponse.split("\n");
    expect(transfer.options[transfer.correctIndex]).toBe(key);
    expect(reasoning).toBeTruthy();
    expect(new Set(transfer.options).size).toBe(4);
    expect(transfer.options).not.toContain(question.explanation);
  });

  it("matches numbered decimal answers without treating them as integer answers", () => {
    const question = {
      prompt: "How many cups?\n1. 1\n2. 1.5\n3. 2\n4. 3",
      expectedResponse: "1.5. Add one half cup to one cup.",
    };
    expect(readTransferChoice(question)?.correctIndex).toBe(1);
    expect(readTransferChoice({ ...question, expectedResponse: "1.75" })).toBeNull();
    expect(readTransferChoice({ ...question, prompt: "How many cups?" })).toBeNull();
  });

  it("accepts executable domain problems and keeps legacy full programs readable", () => {
    const cases = [
      { label: "Three cups", values: [12], expectedOutput: 3 },
      { label: "One cup", values: [4], expectedOutput: 1 },
      { label: "Five cups", values: [20], expectedOutput: 5 },
    ];
    const code = domainSandboxSchema.parse({
      kind: "code_sandbox", title: "Find a quarter", instructions: "Calculate a quarter of the stated cups.",
      language: "javascript", scenario: "A cook divides each batch of flour into four equal portions.",
      variables: ["totalCups"], resultName: "portionCups", solutionExpression: "totalCups / 4",
      buggyExpression: "totalCups * 4", hints: ["Start with the total cups.", "Divide the flour into four parts."], testCases: cases,
    });
    const current = { ...lesson, bridge: { ...lesson.bridge, widget: code } };
    expect(isUsableLesson(current, "code_sandbox")).toBe(true);
    expect(gradeSandbox(makeSandbox(code), { mode: "fill", expression: "totalCups / 4" }).passed).toBe(true);
    const legacy = codeSandboxSchema.parse({
      kind: "code_sandbox", title: "Find a quarter", instructions: "Compute the probability.",
      language: "python", starterCode: "def calculate(data):\n    pass",
      testCases: [{ input: "data = [1, 2, 3, 4, 5]; compute the probability", expectedOutput: "0.5" }],
    });
    expect(isUsableLesson({ ...lesson, bridge: { ...lesson.bridge, widget: legacy } }, "code_sandbox")).toBe(false);
    expect(makeSandbox(legacy).instructions).toContain("the case label");
  });

  it.each(["arts-color-mixture", "math-linear-graphs", "science-forces", "reading-text-evidence"])(
    "validates the interactive payload and checkpoint bounds for %s",
    slug => {
      const widget = seededVisual({ ...target, slug }, lesson.bridge.concept, "Check a result with a second example.");
      expect(interactiveVisualSchema.parse(widget)).toEqual(widget);
      expect(isUsableLesson({ ...lesson, bridge: { ...lesson.bridge, widget } }, "visual_bridge")).toBe(true);
      expect(interactiveVisualSchema.safeParse({ ...widget, visualType: "unknown" }).success).toBe(false);
      const invalid = { ...widget, checkpoints: [{ ...widget.checkpoints[0], value: widget.slider.min - 1 }, ...widget.checkpoints.slice(1)] };
      expect(isUsableLesson({ ...lesson, bridge: { ...lesson.bridge, widget: invalid } }, "visual_bridge")).toBe(false);
    },
  );

  it.each(["math-probability", "engineering-debugging", "engineering-constraints", "science-forces", "science-ecosystems"])(
    "runs the authored expression, defect, and trace for %s",
    slug => {
      const widget = domainSandboxSchema.parse(seededSandbox({ ...target, slug }));
      const exercise = makeSandbox(widget);
      expect(isUsableLesson({ ...lesson, bridge: { ...lesson.bridge, widget } }, "code_sandbox")).toBe(true);
      expect(gradeSandbox(exercise, { mode: "fill", expression: widget.solutionExpression }).passed).toBe(true);
      expect(gradeSandbox(exercise, { mode: "bug", line: 2, expression: widget.buggyExpression }).passed).toBe(false);
      expect(gradeSandbox(exercise, { mode: "bug", line: 2, expression: widget.solutionExpression }).passed).toBe(true);
      expect(gradeSandbox(exercise, { mode: "trace", predictions: widget.testCases.map(test => String(test.expectedOutput)) }).passed).toBe(true);
      expect(sandboxSnippet(exercise).join(" ")).not.toMatch(/trigger|supported|try again/i);
    },
  );
});

describe("Outclass sandbox", () => {
  const widget = codeSandboxSchema.parse({
    kind: "code_sandbox", title: "Compare values", instructions: "Return the classification.",
    language: "javascript", starterCode: "function classify(input) { return 'other' }",
    testCases: [{ input: "3", expectedOutput: "match" }, { input: "2", expectedOutput: "other" }],
  });
  const exercise = makeSandbox(widget);

  it("runs a filled expression with arithmetic and a short-circuited condition", () => {
    expect(evaluateSandboxExpression("input > 0 ? input * 2 + 1 : 1 / 0", 3)).toBe(7);
    expect(gradeSandbox(exercise, {
      mode: "fill", expression: 'input === trigger ? "match" : "other"',
    }).passed).toBe(true);
    expect(gradeSandbox(exercise, {
      mode: "fill", expression: "input === case1 ? result1 : result2",
    }).passed).toBe(true);
  });

  it("requires both the buggy line and a replacement that passes all cases", () => {
    expect(sandboxSnippet(exercise)).toHaveLength(6);
    expect(gradeSandbox(exercise, { mode: "bug", line: 2, expression: "input === trigger" }).passed).toBe(false);
    expect(gradeSandbox(exercise, { mode: "bug", line: 3, expression: "input !== trigger" }).passed).toBe(false);
    expect(gradeSandbox(exercise, { mode: "bug", line: 3, expression: "input === trigger" }).passed).toBe(true);
  });

  it("checks every predicted state before crediting a trace", () => {
    expect(sandboxTrace(exercise, exercise.cases[1])).toEqual([
      "input = 2", "trigger = 3", "matches = input === trigger", 'result = "other"',
    ]);
    expect(gradeSandbox(exercise, { mode: "trace", predictions: ["true"] }).passed).toBe(false);
    expect(gradeSandbox(exercise, { mode: "trace", predictions: ["true", "false"] }).passed).toBe(true);
  });

  it.each([
    "input.value", "input()", "input = 1", "[input]", "input; 3", "unknown",
    "1 / 0", "!".repeat(32) + "true", "1 + ".repeat(58) + "1",
  ])("rejects non-grammar or out-of-bounds expression %s", expression => {
    expect(() => evaluateSandboxExpression(expression, 1)).toThrow();
  });
});
