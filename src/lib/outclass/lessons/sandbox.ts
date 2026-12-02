import type { LessonWidget } from "../generation/schemas";

export type SandboxValue = number | string | boolean;
type Mode = "fill" | "bug" | "trace";
const aliases = [1, 2, 3, 4, 5].flatMap(index => ["case" + index, "result" + index]);
const permittedVariables = new Set(["input", "trigger", ...aliases]);
const characterLimit = 240;
const nodeLimit = 96;

type Expression =
  | { kind: "literal"; value: SandboxValue }
  | { kind: "variable"; name: string }
  | { kind: "unary"; op: string; operand: Expression }
  | { kind: "binary"; op: string; left: Expression; right: Expression }
  | { kind: "condition"; test: Expression; yes: Expression; no: Expression };

type Token = { tag: "value"; value: SandboxValue } | { tag: "name" | "symbol"; text: string };

const precedence: Partial<Record<string, number>> = {
  "||": 1, "&&": 2, "==": 3, "===": 3, "!=": 3, "!==": 3,
  "<": 4, ">": 4, "<=": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "%": 6,
};

function bounded(value: SandboxValue): SandboxValue {
  if ((typeof value === "number" && (!Number.isFinite(value) || Math.abs(value) > 1_000_000_000))
    || (typeof value === "string" && value.length > 160)) {
    throw new Error("Use a shorter value or a number within one billion.");
  }
  return value;
}

function quotedValue(text: string): string {
  if (text.startsWith('"')) return JSON.parse(text) as string;
  return text.slice(1, -1).replace(/\\(['\\nrt])/g, (_all, value: string) => {
    if (value === "n") return "\n";
    if (value === "r") return "\r";
    return value === "t" ? "\t" : value;
  });
}

function tokenize(source: string, variables: ReadonlySet<string>): Token[] {
  if (!source.trim()) throw new Error("Enter an expression.");
  if (source.length > characterLimit) throw new Error("Use an expression of 240 characters or fewer.");
  const tokens: Token[] = [];
  const lex = /\s+|"[^"\\\n]*(?:\\["\\nrt][^"\\\n]*)*"|'[^'\\\n]*(?:\\['\\nrt][^'\\\n]*)*'|(?:\d+(?:\.\d+)?|\.\d+)|[A-Za-z_][\w]*|===|!==|<=|>=|==|!=|&&|\|\||[()+\-*/%?!:<>]/gy;
  while (lex.lastIndex < source.length) {
    const match = lex.exec(source);
    if (!match) throw new Error("Use literals, the listed variables, and the listed operators.");
    const token = match[0];
    if (!token.trim()) continue;
    if (token.startsWith("'") || token.startsWith('"')) {
      tokens.push({ tag: "value", value: bounded(quotedValue(token)) });
    } else if (/^(?:\d|\.)/.test(token)) {
      tokens.push({ tag: "value", value: bounded(Number(token)) });
    } else if (token === "true" || token === "false") {
      tokens.push({ tag: "value", value: token === "true" });
    } else if (/^[A-Za-z_]/.test(token)) {
      if (!variables.has(token)) throw new Error("Use only the variables listed for this exercise.");
      tokens.push({ tag: "name", text: token });
    } else {
      tokens.push({ tag: "symbol", text: token });
    }
    if (tokens.length > nodeLimit) throw new Error("The expression has too many operations.");
  }
  return tokens;
}

function parse(source: string, variables: ReadonlySet<string> = permittedVariables): Expression {
  const tokens = tokenize(source, variables);
  let cursor = 0;

  function symbol(): string | undefined {
    const next = tokens[cursor];
    return next?.tag === "symbol" ? next.text : undefined;
  }

  function take(text: string) {
    if (symbol() !== text) return false;
    cursor++;
    return true;
  }

  function requireSymbol(text: string) {
    if (!take(text)) throw new Error("Expected " + text + ".");
  }

  function atom(depth: number): Expression {
    if (depth > 30) throw new Error("The expression is nested too deeply.");
    const token = tokens[cursor++];
    if (token?.tag === "value") return { kind: "literal", value: token.value };
    if (token?.tag === "name") return { kind: "variable", name: token.text };
    if (token?.tag === "symbol" && (token.text === "!" || token.text === "-" || token.text === "+")) {
      return { kind: "unary", op: token.text, operand: atom(depth + 1) };
    }
    if (token?.tag === "symbol" && token.text === "(") {
      const nested = expression(0, depth + 1);
      requireSymbol(")");
      return nested;
    }
    throw new Error("Expected a value or a parenthesized expression.");
  }

  function expression(minimum: number, depth: number): Expression {
    let left = atom(depth);
    while (true) {
      const op = symbol();
      const weight = op && Object.hasOwn(precedence, op) ? precedence[op] : undefined;
      if (!op || weight === undefined || weight < minimum) break;
      cursor++;
      left = { kind: "binary", left, op, right: expression(weight + 1, depth + 1) };
    }
    if (minimum === 0 && take("?")) {
      const yes = expression(0, depth + 1);
      requireSymbol(":");
      return { kind: "condition", test: left, yes, no: expression(0, depth + 1) };
    }
    return left;
  }

  const result = expression(0, 0);
  if (cursor !== tokens.length) throw new Error("Finish the expression using the listed operators.");
  return result;
}

function numeric(value: SandboxValue): number {
  if (typeof value !== "number") throw new Error("Use numbers with arithmetic and comparison operators.");
  return value;
}

function binary(op: string, left: SandboxValue, right: SandboxValue): SandboxValue {
  switch (op) {
    case "==": case "===": return left === right;
    case "!=": case "!==": return left !== right;
    case "+": {
      if (typeof left === "string" && typeof right === "string") return left + right;
      return numeric(left) + numeric(right);
    }
    case "-": return numeric(left) - numeric(right);
    case "*": return numeric(left) * numeric(right);
    case "/": return numeric(left) / numeric(right);
    case "%": return numeric(left) % numeric(right);
    case "<": return numeric(left) < numeric(right);
    case ">": return numeric(left) > numeric(right);
    case "<=": return numeric(left) <= numeric(right);
    case ">=": return numeric(left) >= numeric(right);
    default: throw new Error("Choose a supported operator.");
  }
}

function execute(ast: Expression, values: Readonly<Record<string, SandboxValue>>): SandboxValue {
  let steps = 0;

  function visit(node: Expression): SandboxValue {
    if (++steps > nodeLimit) throw new Error("The expression reached its step limit.");
    switch (node.kind) {
      case "literal": return node.value;
      case "variable": {
        if (!Object.hasOwn(values, node.name)) throw new Error("This exercise doesn't have that case.");
        return values[node.name];
      }
      case "unary": {
        const value = visit(node.operand);
        return node.op === "!" ? !value : bounded(node.op === "-" ? -numeric(value) : numeric(value));
      }
      case "condition": return visit(visit(node.test) ? node.yes : node.no);
      case "binary": {
        const left = visit(node.left);
        if (node.op === "&&") return Boolean(left) && Boolean(visit(node.right));
        if (node.op === "||") return Boolean(left) || Boolean(visit(node.right));
        return bounded(binary(node.op, left, visit(node.right)));
      }
    }
  }

  return visit(ast);
}

export function evaluateSandboxExpression(expression: string, input: SandboxValue, trigger: SandboxValue = input) {
  return execute(parse(expression), { input: bounded(input), trigger: bounded(trigger) });
}

function sampleValue(raw: string): SandboxValue {
  const value = raw.trim();
  if (/^[-+]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) {
    const number = Number(value);
    if (Number.isFinite(number) && Math.abs(number) <= 1_000_000_000) return number;
  }
  if (/^true$/i.test(value)) return true;
  if (/^false$/i.test(value)) return false;
  if (/^"(?:[^"\\\n]|\\["\\nrt])*"$/.test(value) || /^'(?:[^'\\\n]|\\['\\nrt])*'$/.test(value)) {
    return quotedValue(value);
  }
  return value;
}

type SandboxWidget = Extract<LessonWidget, { kind: "code_sandbox" }>;
type DomainSandbox = Extract<SandboxWidget, { variables: string[] }>;
type TestCase = { input: SandboxValue; expected: SandboxValue; inputs?: Record<string, SandboxValue> };

export type SandboxExercise = {
  instructions: string;
  sourceCode: string;
  cases: TestCase[];
  domain?: Pick<DomainSandbox, "scenario" | "variables" | "resultName" | "solutionExpression" | "buggyExpression" | "hints">;
};

export type SandboxEvidence =
  | { mode: "fill"; expression: string }
  | { mode: "bug"; line: number; expression: string }
  | { mode: "trace"; predictions: string[] };

type ResultRow = TestCase & { actual: SandboxValue | null; passed: boolean };
export type SandboxResult = { mode: Mode; passed: boolean; rows: ResultRow[]; note?: string };

function caseInputs(variables: string[], values: SandboxValue[]) {
  return Object.fromEntries(variables.map((variable, index) => [variable, values[index]]));
}

function equalResult(actual: SandboxValue | null, expected: SandboxValue) {
  return typeof actual === "number" && typeof expected === "number"
    ? Math.abs(actual - expected) <= 1e-8 * Math.max(1, Math.abs(expected))
    : actual === expected;
}

function usesVariable(node: Expression, name: string): boolean {
  switch (node.kind) {
    case "literal": return false;
    case "variable": return node.name === name;
    case "unary": return usesVariable(node.operand, name);
    case "binary": return usesVariable(node.left, name) || usesVariable(node.right, name);
    case "condition":
      return usesVariable(node.test, name) || usesVariable(node.yes, name) || usesVariable(node.no, name);
  }
}

export function isRunnableSandbox(widget: DomainSandbox) {
  const { variables, resultName, testCases } = widget;
  if (new Set(variables).size !== variables.length || variables.includes(resultName)
    || new Set(testCases.map(test => test.label)).size !== testCases.length
    || new Set(testCases.map(test => JSON.stringify(test.values))).size !== testCases.length
    || new Set(testCases.map(test => test.expectedOutput)).size < 2
    || testCases.some(test => test.values.length !== variables.length)) return false;
  try {
    const names = new Set(variables);
    const solution = parse(widget.solutionExpression, names);
    const defect = parse(widget.buggyExpression, names);
    if (!variables.every(name => usesVariable(solution, name))) return false;
    const checks = testCases.map(test => {
      const inputs = caseInputs(variables, test.values);
      return {
        passes: equalResult(execute(solution, inputs), test.expectedOutput),
        detectsDefect: !equalResult(execute(defect, inputs), test.expectedOutput),
      };
    });
    return checks.every(check => check.passes) && checks.some(check => check.detectsDefect);
  } catch {
    return false;
  }
}

export function makeSandbox(widget: SandboxWidget): SandboxExercise {
  if ("variables" in widget) {
    const { instructions, scenario, variables, resultName, solutionExpression, buggyExpression, hints, testCases } = widget;
    return {
      instructions,
      sourceCode: "",
      domain: { scenario, variables, resultName, solutionExpression, buggyExpression, hints },
      cases: testCases.map(test => ({
        input: test.label, inputs: caseInputs(variables, test.values), expected: test.expectedOutput,
      })),
    };
  }
  const distinct = new Map<SandboxValue, SandboxValue>();
  for (const sample of widget.testCases) {
    const input = sampleValue(sample.input);
    if (!distinct.has(input)) distinct.set(input, sampleValue(sample.expectedOutput));
  }
  const cases = [...distinct].map(([input, expected]) => ({ input, expected }));

  if (new Set(distinct.values()).size < 2) {
    let input = "another case";
    while (distinct.has(input)) input += "!";
    cases.push({ input, expected: cases[0].expected === "other" ? "match" : "other" });
  }

  const hasCompositeInput = cases.some(test => typeof test.input === "string" && test.input.length > 16);
  const instructions = hasCompositeInput
    ? "Use the source example to predict each result. In this editor, input contains the case label and the expression returns the matching result."
    : widget.instructions;
  return { instructions, sourceCode: widget.starterCode, cases };
}

export function sandboxSnippet(exercise: SandboxExercise) {
  if (exercise.domain) {
    const { variables, resultName, buggyExpression } = exercise.domain;
    return ["function solve(" + variables.join(", ") + ") {", "  const " + resultName + " = " + buggyExpression + ";",
      "  return " + resultName + ";", "}"];
  }
  const [first, ...rest] = exercise.cases;
  const literal = (value: SandboxValue) => JSON.stringify(value);
  const branches = rest.slice(0, -1).map(row => "input === " + literal(row.input) + " ? " + literal(row.expected) + " : ");
  const otherwise = branches.join("") + literal(rest.at(-1)?.expected ?? "other");

  return [
    "function evaluate(input) {",
    "  const trigger = " + literal(first.input) + ";",
    "  const matches = input !== trigger;",
    "  const otherwise = " + otherwise + ";",
    "  return matches ? " + literal(first.expected) + " : otherwise;",
    "}",
  ];
}

export function sandboxTrace(exercise: SandboxExercise, test: TestCase) {
  if (exercise.domain && test.inputs) {
    const { resultName, solutionExpression } = exercise.domain;
    return [
      ...Object.entries(test.inputs).map(([name, value]) => name + " = " + JSON.stringify(value)),
      resultName + " = " + solutionExpression,
      resultName + " = " + JSON.stringify(test.expected),
    ];
  }
  return [
    "input = " + JSON.stringify(test.input),
    "trigger = " + JSON.stringify(exercise.cases[0].input),
    "matches = input === trigger",
    "result = " + JSON.stringify(test.expected),
  ];
}

export function gradeSandbox(exercise: SandboxExercise, evidence: SandboxEvidence): SandboxResult {
  const { mode } = evidence;
  if (exercise.domain) {
    if (mode === "trace") {
      const rows = exercise.cases.map((test, index) => {
        const predicted = evidence.predictions[index]?.trim();
        const actual = predicted ? sampleValue(predicted) : null;
        return { ...test, actual, passed: equalResult(actual, test.expected) };
      });
      return { mode, rows, passed: evidence.predictions.length === rows.length && rows.every(row => row.passed) };
    }
    if (mode === "bug" && evidence.line !== 2) {
      return { mode, rows: [], passed: false, note: "Follow the expression that calculates " + exercise.domain.resultName + "." };
    }
    try {
      const tree = parse(evidence.expression, new Set(exercise.domain.variables));
      const rows = exercise.cases.map(test => {
        const actual = execute(tree, test.inputs ?? {});
        return { ...test, actual, passed: equalResult(actual, test.expected) };
      });
      return { mode, rows, passed: rows.every(row => row.passed) };
    } catch (error) {
      return { mode, rows: [], passed: false, note: error instanceof Error ? error.message : "Check the expression." };
    }
  }
  if (mode === "trace") {
    const rows = exercise.cases.map((test, index) => {
      const prediction = evidence.predictions[index]?.trim().toLowerCase();
      const actual = prediction === "true" ? true : prediction === "false" ? false : null;
      const expected = test.input === exercise.cases[0].input;
      return { ...test, expected, actual, passed: actual === expected };
    });
    return { mode, rows, passed: evidence.predictions.length === rows.length && rows.every(row => row.passed) };
  }

  if (mode === "bug" && evidence.line !== 3) {
    return { mode, rows: [], passed: false, note: "Follow the value that decides whether the input matches the trigger." };
  }

  try {
    const tree = parse(evidence.expression);
    const trigger = exercise.cases[0].input;
    const caseValues = Object.fromEntries(exercise.cases.flatMap((test, index) => [
      ["case" + (index + 1), test.input], ["result" + (index + 1), test.expected],
    ]));
    const rows = exercise.cases.map(test => {
      const outcome = execute(tree, { ...caseValues, input: test.input, trigger });
      if (mode === "bug" && typeof outcome !== "boolean") {
        throw new Error("The matches comparison needs a true or false value.");
      }
      const actual = mode === "fill" ? outcome : outcome
        ? exercise.cases[0].expected
        : exercise.cases.slice(1).find(next => next.input === test.input)?.expected ?? exercise.cases.at(-1)!.expected;
      return { ...test, actual, passed: actual === test.expected };
    });
    return { mode, rows, passed: rows.every(row => row.passed) };
  } catch (error) {
    return { mode, rows: [], passed: false, note: error instanceof Error ? error.message : "Check the expression." };
  }
}
