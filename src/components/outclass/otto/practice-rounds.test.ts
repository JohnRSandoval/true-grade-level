import { describe, expect, it } from "vitest";
import { initialPractice, practiceReducer } from "./practice-rounds";

const hit = { type: "answer", option: 2, correctIndex: 2 } as const;
const miss = { type: "answer", option: 0, correctIndex: 2 } as const;
const next = { type: "next" } as const;
const retry = { type: "retry" } as const;
const replay = { type: "replay" } as const;

describe("Otto targeted practice rounds", () => {
  it("starts in original order and locks the first answer, including option zero", () => {
    const start = initialPractice(4);
    expect(start).toMatchObject({
      queue: [0, 1, 2, 3], position: 0, selected: null, missed: [], review: 0, rotation: 0,
    });
    const wrong = practiceReducer(start, miss);
    expect(practiceReducer(wrong, hit)).toEqual(wrong);
    expect(practiceReducer(wrong, miss)).toEqual(wrong);
    expect(wrong).toMatchObject({ selected: 0, missed: [0] });
    const second = practiceReducer(wrong, next);
    expect(second).toMatchObject({ position: 1, selected: null, missed: [0], review: 0, rotation: 0 });
    const right = practiceReducer(second, hit);
    expect(practiceReducer(right, miss)).toEqual(right);
    expect(right).toMatchObject({ selected: 2, missed: [0] });
    expect(start).toMatchObject({ position: 0, selected: null, missed: [] });
  });

  it("keeps noncontiguous original indices and narrows the next pass to only the remaining misses", () => {
    const first = [hit, next, miss, next, hit, next, miss].reduce(practiceReducer, initialPractice(4));
    expect(first).toMatchObject({ position: 3, missed: [1, 3], review: 0, rotation: 0 });
    expect(practiceReducer(first, next)).toEqual(first);

    const second = practiceReducer(first, retry);
    expect(second).toMatchObject({ queue: [1, 3], position: 0, selected: null, missed: [], review: 1, rotation: 1, firstMisses: 2 });
    const repeated = [hit, next, miss].reduce(practiceReducer, second);
    expect(repeated).toMatchObject({ position: 1, missed: [3], selected: 0, review: 1, rotation: 1 });
    const third = practiceReducer(repeated, retry);
    expect(third).toMatchObject({ queue: [3], position: 0, missed: [], selected: null, review: 2, rotation: 2, firstMisses: 2 });
    const last = practiceReducer(third, hit);
    expect(last).toMatchObject({ queue: [3], selected: 2, missed: [], review: 2, rotation: 2, firstMisses: 2 });
    expect(practiceReducer(last, next)).toEqual(last);
    expect(practiceReducer(last, retry)).toEqual(last);

    const reset = practiceReducer(last, replay);
    expect(reset).toEqual({ ...initialPractice(4), rotation: 3, firstMisses: 0 });
    expect([miss, next, hit, next, hit, next, hit, retry].reduce(practiceReducer, reset))
      .toMatchObject({ queue: [0], review: 1, rotation: 4, firstMisses: 1 });
  });

  it("never offers an empty retry after a perfect first pass", () => {
    const perfect = [hit, next, hit].reduce(practiceReducer, initialPractice(2));
    expect(practiceReducer(perfect, retry)).toEqual(perfect);
    expect(perfect).toMatchObject({ queue: [0, 1], missed: [], position: 1, review: 0, rotation: 0, firstMisses: 0 });
    expect(practiceReducer(perfect, replay)).toEqual({ ...initialPractice(2), rotation: 1 });
  });

  it("does not restart mid-pass, even after a missed answer", () => {
    const first = practiceReducer(initialPractice(3), miss);
    expect(practiceReducer(first, retry)).toEqual(first);
    expect(practiceReducer(first, replay)).toEqual(first);
    expect(first).toMatchObject({ queue: [0, 1, 2], position: 0, missed: [0], review: 0, rotation: 0 });
  });

  it("excludes unchecked lesson slides and supports retry or replay from an unchecked final slide", () => {
    const lesson = [next, miss, next, next].reduce(practiceReducer, initialPractice(4));
    expect(lesson).toMatchObject({ position: 3, selected: null, missed: [1], review: 0, rotation: 0 });
    expect(practiceReducer(lesson, next)).toEqual(lesson);
    expect(practiceReducer(lesson, retry)).toMatchObject({
      queue: [1], position: 0, selected: null, missed: [], review: 1, rotation: 1,
    });
    expect(practiceReducer(lesson, replay)).toEqual({ ...initialPractice(4), rotation: 1 });
  });
});
