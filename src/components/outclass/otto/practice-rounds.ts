// Everything here stays in the open chat. A second try is practice, and
// never changes a skill estimate or the original game score.
export type PracticeState = {
  size: number;
  queue: number[];
  position: number;
  selected: number | null;
  missed: number[];
  review: number;
  rotation: number;
  firstMisses: number;
};

export function initialPractice(size: number): PracticeState {
  return {
    size, queue: Array.from({ length: size }, (_, i) => i),
    position: 0, selected: null, missed: [], review: 0, rotation: 0, firstMisses: 0,
  };
}

type PracticeAction =
  | { type: "answer"; option: number; correctIndex: number }
  | { type: "next" | "retry" | "replay" };

export function practiceReducer(state: PracticeState, action: PracticeAction): PracticeState {
  const { queue, position, missed, rotation, review } = state;
  const last = position === queue.length - 1;
  switch (action.type) {
    case "answer":
      if (state.selected !== null) return state;
      return { ...state, selected: action.option,
        missed: action.option === action.correctIndex ? missed : [...missed, queue[position]] };
    case "next":
      // Lessons can contain a reading step without a question.
      return last ? state : { ...state, position: position + 1, selected: null };
    case "retry":
      if (!last || !missed.length) return state;
      return { ...state, queue: missed, position: 0, selected: null, missed: [],
        review: review + 1, rotation: rotation + 1, firstMisses: review ? state.firstMisses : missed.length };
    case "replay":
      return last ? { ...initialPractice(state.size), rotation: rotation + 1 } : state;
  }
}
