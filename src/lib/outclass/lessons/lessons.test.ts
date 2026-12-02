import { describe, expect, it } from "vitest";
import { seededLesson } from "../generation/fallback";
import { codeSandboxSchema, isUsableLesson, visualBridgeSchema, type Question } from "../generation/schemas";
import type { OutclassSkillNode } from "../types";
import { passesAnalogy, transferChoices, visualPairs } from "./checks";
import { lessonRouteId, readLessonRouteId } from "./route-id";
import { evaluateSandboxExpression, gradeSandbox, makeSandbox, sandboxSnippet, sandboxTrace } from "./sandbox";

describe("Outclass lesson launch and transfer", () => {
  const first = "169f728b-be17-43ac-b8e0-302f0d775a54";
  const second = "2578742e-dbf1-4229-837b-ed1076be4ddc";
  const source = { id: first, title: "Recognize patterns" } as OutclassSkillNode;
  const target = { id: second, title: "Compare quantities", subject_id: "math" } as OutclassSkillNode;
  const question: Question = {
    prompt: "Which value is larger?", options: ["One", "Four", "Three", "Two"], correctIndex: 1,
    explanation: "Four exceeds the other values.", transferHook: "Use a number line.", estimatedSeconds: 20,
  };
  const lesson = seededLesson(source, target, question, question, "Compare the value at the end of each pattern.", "visual_bridge");

  it("validates stable links and different skill IDs", () => {
    expect(readLessonRouteId(lessonRouteId(first, second, "visual_bridge"))).toEqual({
      sourceId: first, targetId: second, widget: "visual_bridge",
    });
    expect(readLessonRouteId(lessonRouteId(first, first, "code_sandbox"))).toBeNull();
    expect(readLessonRouteId(first + "~" + second + "~other")).toBeNull();
  });

  it("requires all analogy matches and visits every checkpoint", () => {
    const widget = visualBridgeSchema.parse(lesson.bridge.widget);
    expect(visualPairs(widget).map(point => point.value)).toEqual([1, 2, 3]);
    expect(passesAnalogy(widget, [0, 1, 2], [2, 1, 0])).toBe(true);
    expect(passesAnalogy(widget, [1, 0, 2], [2, 1, 0])).toBe(false);
    expect(passesAnalogy(widget, [0, 1, 2], [0, 1])).toBe(false);
  });

  it("uses the seeded multiple-choice options and a separate reasoning exercise", () => {
    expect(transferChoices(lesson, 0)).toMatchObject({
      prompt: question.prompt, options: question.options, correctIndex: question.correctIndex,
    });
    const reasoning = transferChoices(lesson, 1);
    expect(reasoning.options[reasoning.correctIndex]).toBe(lesson.transfer[1].expectedResponse);
    expect(new Set(reasoning.options).size).toBe(reasoning.options.length);
  });

  it("accepts generated scalar expressions and rejects cached full programs", () => {
    const cases = [
      { input: "12", expectedOutput: "3" },
      { input: "4", expectedOutput: "1" },
      { input: "20", expectedOutput: "5" },
    ];
    const code = codeSandboxSchema.parse({
      kind: "code_sandbox", title: "Find a quarter", instructions: "Calculate one quarter of input.",
      language: "javascript", starterCode: "result = ___", testCases: cases,
    });
    const current = { ...lesson, bridge: { ...lesson.bridge, widget: code } };
    expect(isUsableLesson(current, "code_sandbox")).toBe(true);
    expect(gradeSandbox(makeSandbox(code), { mode: "fill", expression: "input / 4" }).passed).toBe(true);
    const legacy = { ...code, starterCode: "def calculate(data):\n    pass",
      testCases: [{ input: "data = [1, 2, 3, 4, 5]; compute the probability", expectedOutput: "0.5" }] };
    expect(isUsableLesson({ ...lesson, bridge: { ...lesson.bridge, widget: legacy } }, "code_sandbox")).toBe(false);
    expect(makeSandbox(legacy).instructions).toContain("the case label");
  });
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
