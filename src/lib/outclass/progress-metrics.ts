export function rollingMastery(events: readonly {
  upgraded_skills: unknown;
  observed_mastery_seconds: number[];
}[]) {
  const upgraded = events.reduce((sum, event) =>
    sum + (Array.isArray(event.upgraded_skills) ? event.upgraded_skills.length : 0), 0);
  const measured = events.flatMap(event => event.observed_mastery_seconds);
  const averageDays = measured.length
    ? measured.reduce((sum, seconds) => sum + seconds, 0) / measured.length / 86_400
    : null;
  return { upgraded, averageDays };
}

export function activeStreak(days: number, lastActiveDate: string | null, now = Date.now()): number {
  const yesterday = new Date(now - 86_400_000).toISOString().slice(0, 10);
  return lastActiveDate && lastActiveDate >= yesterday ? days : 0;
}
