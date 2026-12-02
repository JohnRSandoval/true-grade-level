import { describe, expect, it } from "vitest";
import { calculateExpression } from "./calculator";

describe("Outclass scientific calculator", () => {
  it("respects parentheses, operator precedence, and right-associative powers", () => {
    expect(calculateExpression("2 + 3 * 4")).toBe(14);
    expect(calculateExpression("(2 + 3) × 4 ÷ 2")).toBe(10);
    expect(calculateExpression("2^3^2")).toBe(512);
    expect(calculateExpression("−2^2 + (-2)^2")).toBe(0);
    expect(calculateExpression("2^-3")).toBe(.125);
  });

  it("supports roots, base-ten and natural logs, constants, and previous answers", () => {
    expect(calculateExpression("√(81) + log(1000) + ln(e)")).toBe(13);
    expect(calculateExpression("ANS / π + 3.5e-1", 2 * Math.PI)).toBeCloseTo(2.35);
  });

  it("interprets trigonometry in the selected angle unit", () => {
    expect(calculateExpression("sin(30) + cos(60) + tan(45)")).toBeCloseTo(2);
    expect(calculateExpression("sin(π/2) + cos(π)", null, "rad")).toBeCloseTo(0);
  });

  it.each(["1/0", "sqrt(-1)", "ln(0)", "tan(90)", "tan(π/2) + ANS", "1e309", "5^1000"])(
    "rejects a non-finite result for %s", source => {
      expect(() => calculateExpression(source, null, source.includes("π") ? "rad" : "deg")).toThrow("no finite result");
    },
  );

  it.each(["ANS", "5(", "2 +", "sin 90", "2 3", "window.alert(1)", "process.exit()", "1;2", "1," + "2".repeat(200)])(
    "rejects an unsupported expression %s", source => {
      expect(() => calculateExpression(source)).toThrow();
    },
  );
});
