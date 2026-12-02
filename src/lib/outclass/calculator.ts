export type AngleUnit = "deg" | "rad";
export const calculatorInputLimit = 192;

const operatorPrecedence = new Map([
  ["+", 1], ["-", 1], ["*", 2], ["/", 2], ["^", 4],
]);
const functions = new Set(["sqrt", "log", "ln", "sin", "cos", "tan"]);

function finite(value: number): number {
  if (!Number.isFinite(value)) throw new Error("This operation has no finite result.");
  return value;
}

function tokenize(source: string): string[] {
  if (!source.trim()) throw new Error("Enter an expression.");
  if (source.length > calculatorInputLimit) throw new Error("The expression is too long.");

  const input = source.toLowerCase().replaceAll("×", "*").replaceAll("÷", "/")
    .replaceAll("−", "-").replaceAll("π", "pi").replaceAll("√", "sqrt");
  const lexer = /\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[+\-*/^()]/gy;
  const tokens: string[] = [];
  while (lexer.lastIndex < input.length) {
    const match = lexer.exec(input);
    if (!match) throw new Error("Use numbers, calculator functions, and arithmetic symbols.");
    if (match[0].trim()) tokens.push(match[0]);
  }
  return tokens;
}

function applyFunction(name: string, value: number, unit: AngleUnit): number {
  if (name === "sqrt") return Math.sqrt(value);
  if (name === "log") return Math.log10(value);
  if (name === "ln") return Math.log(value);

  // Reduce the angle before converting to radians so large degree inputs stay usable.
  const radians = unit === "deg" ? (value % 360) * Math.PI / 180 : value;
  if (name === "sin") return Math.sin(radians);
  if (name === "cos") return Math.cos(radians);
  if (Math.abs(Math.cos(radians)) < Number.EPSILON * 2) return NaN;
  return Math.tan(radians);
}

function applyOperator(symbol: string, left: number, right: number): number {
  switch (symbol) {
    case "+": return left + right;
    case "-": return left - right;
    case "*": return left * right;
    case "/": return left / right;
    case "^": return left ** right;
    default: throw new Error("Use a supported arithmetic operator.");
  }
}

export function calculateExpression(source: string, previousAnswer: number | null = null, unit: AngleUnit = "deg"): number {
  const tokens = tokenize(source);
  let cursor = 0;

  function expect(symbol: string) {
    if (tokens[cursor] !== symbol) throw new Error(`Expected “${symbol}”.`);
    cursor++;
  }

  function expression(minPrecedence = 1): number {
    let left = term();
    while (cursor < tokens.length) {
      const operator = tokens[cursor];
      const precedence = operatorPrecedence.get(operator);
      if (precedence === undefined || precedence < minPrecedence) break;
      cursor++;
      const right = expression(operator === "^" ? precedence : precedence + 1);
      left = finite(applyOperator(operator, left, right));
    }
    return left;
  }

  function term(): number {
    const token = tokens[cursor++];
    if (token === "-" || token === "+") {
      const value = expression(3);
      return token === "-" ? -value : value;
    }
    if (token === "(") {
      const value = expression();
      expect(")");
      return value;
    }
    if (token === "pi") return Math.PI;
    if (token === "e") return Math.E;
    if (token === "ans") {
      if (previousAnswer === null) throw new Error("Calculate a result before using ANS.");
      return finite(previousAnswer);
    }
    if (functions.has(token)) {
      expect("(");
      const value = expression();
      expect(")");
      return finite(applyFunction(token, value, unit));
    }
    if (token && /^[\d.]/.test(token)) return finite(Number(token));
    throw new Error("Expected a number, constant, or function.");
  }

  const value = expression();
  if (cursor !== tokens.length) throw new Error("Check your operators and parentheses.");
  return value;
}
