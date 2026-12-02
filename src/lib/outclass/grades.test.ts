import { describe, expect, it } from "vitest";
import { formatGradeEquivalent, gradeToPriorTheta } from "./grades";

const grades = [
  [0, "Kindergarten"], [1, "Grade 1"], [2, "Grade 2"], [3, "Grade 3"], [4, "Grade 4"],
  [5, "Grade 5"], [6, "Grade 6"], [7, "Grade 7"], [8, "Grade 8"], [9, "Grade 9"],
  [10, "Grade 10"], [11, "Grade 11"], [12, "Grade 12"], [13, "College Yr 1"],
  [14, "College Yr 2"], [15, "College Yr 3"], [16, "College Yr 4"], [17, "College Yr 5"],
  [18, "College Yr 6"],
] as const;

describe("Outclass grades", () => {
  it.each(grades)("formats grade %i and initializes its theta", (grade, label) => {
    expect(formatGradeEquivalent(grade)).toBe(label);
    expect(gradeToPriorTheta(grade)).toBeCloseTo(-2.5 + grade * 5 / 18);
    if (grade > 0) expect(gradeToPriorTheta(grade)).toBeGreaterThan(gradeToPriorTheta(grade - 1));
  });

  it("interpolates fractional estimates while keeping their current display grade", () => {
    expect(formatGradeEquivalent(7.5)).toBe("Grade 7");
    expect(formatGradeEquivalent(12.9)).toBe("Grade 12");
    expect(formatGradeEquivalent(16.9)).toBe("College Yr 4");
    expect(gradeToPriorTheta(7.5)).toBeCloseTo((gradeToPriorTheta(7) + gradeToPriorTheta(8)) / 2);
  });

  it.each([-1, 19, Infinity, NaN])("rejects invalid grade %s", grade => {
    expect(() => formatGradeEquivalent(grade)).toThrow(RangeError);
    expect(() => gradeToPriorTheta(grade)).toThrow(RangeError);
  });
});
