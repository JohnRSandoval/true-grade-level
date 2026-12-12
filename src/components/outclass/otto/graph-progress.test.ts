import { describe, expect, it } from "vitest";
import { checkPoint, checkPrediction, toggleSign } from "./graph-progress";

describe("finding graph targets", () => {
  it.each([[2, 6], [6, 2]])("lets learners find both roots starting at slider index %i", (a, b) => {
    const goals = [2, 6];
    const first = checkPoint([], goals, a, 0, 0);
    expect(first.found).toEqual([a]);
    expect(first.message).toContain("other crossing");
    expect(checkPoint(first.found, goals, a, 0, 0).found).toEqual([a]);
    const miss = checkPoint(first.found, goals, 4, -4, 0);
    expect(miss.found).toEqual([a]);
    expect(miss.message).toContain("higher");
    expect(checkPoint(miss.found, goals, b, 0, 0)).toEqual({ found: [a, b], message: "" });
    expect(first.found).toEqual([a]);
  });

  it("nudges in y without giving away x or accepting a nearby point", () => {
    const miss = checkPoint([], [7], 6, 18, 16);
    expect(miss.found).toEqual([]);
    expect(miss.message).toContain("lower");
    expect(miss.message).not.toContain("7");
    expect(checkPoint(miss.found, [7], 7, 16, 16).found).toEqual([7]);
  });
});

describe("graph prediction answers", () => {
  it.each(["", " ", "-", "1e1", "0xA", "10.000000000000001", "10 m", "2+8", "ten", "Infinity"])(
    "keeps malformed input out of feedback for '%s'", text => {
      expect(checkPrediction(text, 10)).toBe("invalid");
    });
  it("supports signed values and changing the sign on a mobile keypad", () => {
    expect(checkPrediction("  +10 ", 10)).toBe("correct");
    expect(checkPrediction("-10", -10)).toBe("correct");
    expect(checkPrediction("−10.0", -10)).toBe("correct");
    expect(checkPrediction("10", -10)).toBe("retry");
    expect(toggleSign("-10")).toBe("10");
    expect(toggleSign(toggleSign("6"))).toBe("6");
    expect(checkPrediction(toggleSign("") + "2", -2)).toBe("correct");
  });
});
