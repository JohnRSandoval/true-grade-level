// Practice never writes to the mastery ledger. Each missed skill returns once
// at the end of the queue so the learner recalls the method after a break.
export type Try = { index: number; second: boolean };
export type RoundState = {
  queue: Try[];
  history: (Try & { correct: boolean })[];
};

export function startRound(size: number): RoundState {
  return { queue: Array.from({ length: size }, (_, index) => ({ index, second: false })), history: [] };
}

export function advanceRound(state: RoundState, correct: boolean): RoundState {
  const [active, ...queue] = state.queue;
  if (!active) return state;
  if (!correct && !active.second) queue.push({ ...active, second: true });
  return { queue, history: [...state.history, { ...active, correct }] };
}
