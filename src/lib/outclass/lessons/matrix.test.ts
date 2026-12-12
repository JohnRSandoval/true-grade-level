import { expect, it } from "vitest";
import { lessonSubmissionSchema } from "./contract";
import { matrixProblem, passesMatrix, transform } from "./matrix";

const problem = {
  prompt: "The matrix with rows (2, 0) and (0, 3) acts on the column (4, 5). What is the resulting column?",
  options: ["(6, 8)", "(8, 10)", "(12, 15)", "(8, 15)"],
};

it("plots the input and every option independent of answer order", () => {
  expect(matrixProblem(problem)).toEqual({
    input: [4, 5], matrix: [[2, 0], [0, 3]], choices: [[6, 8], [8, 10], [12, 15], [8, 15]], extent: 15,
  });
  expect(matrixProblem({ ...problem, options: [...problem.options].reverse() })?.choices[0]).toEqual([8, 15]);
  expect(matrixProblem({ ...problem, options: ["yes", "no"] })).toBeUndefined();
  expect(matrixProblem({ ...problem, mentalMathOnly: true })).toBeUndefined();
  expect(matrixProblem({ ...problem, prompt: "Pick (2, 0), (0, 3) or (4, 5)." })).toBeUndefined();
});

it("interprets images of basis vectors as columns, including signed coordinates", () => {
  const task = matrixProblem({
    prompt: "A linear map sends (1, 0) to (2, 1) and (0, 1) to (0, 3). Where does it send (−1, 2)?",
    options: ["(−2, 5)", "(−1, 5)"],
  })!;
  expect(task.matrix).toEqual([[2, 0], [1, 3]]);
  expect(transform(task.matrix, task.input)).toEqual([-2, 5]);
});

it("requires two correct plots and rejects malformed submissions", () => {
  expect(passesMatrix([[4, 3], [-2, 6]])).toBe(true);
  expect(passesMatrix([[4, 3], [2, 6]])).toBe(false);
  expect(passesMatrix([[4, 3]])).toBe(false);
  expect(lessonSubmissionSchema.safeParse({ kind: "matrix", points: [[4, 3], [-2, 6]] }).success).toBe(true);
  for (const points of [[], [[4, 3]], [[1, 2], [1, 2.2]], [[1, 2], [1, 20000]]]) {
    expect(lessonSubmissionSchema.safeParse({ kind: "matrix", points }).success).toBe(false);
  }
});
