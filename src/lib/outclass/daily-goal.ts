export const dailyBridgeGoals = [1, 3, 5] as const;
export const defaultDailyBridgeGoal = 3;
export const dailyBridgeBonusXp = 10;

export type DailyBridgeGoal = (typeof dailyBridgeGoals)[number];
export type DailyBridgeProgress = { completed: number; target: DailyBridgeGoal; bonusXp: number };

export function isDailyBridgeGoal(value: unknown): value is DailyBridgeGoal {
  return dailyBridgeGoals.some(goal => goal === value);
}
