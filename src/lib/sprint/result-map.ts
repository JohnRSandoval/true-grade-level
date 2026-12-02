import { DOMAIN_ORDER, type DomainId } from "../domains";
import { formatGradeEquivalent } from "../outclass/grades";
import { starterSubjects } from "../outclass/subjects";
import type { PublicSkillMap } from "../pilot-types";
import type { SprintPublicMap, SprintResult } from "./contract";

const legacyAxes = {
  quantitative_math: { id: "math", title: "Math" },
  systems_and_cs: { id: "engineering", title: "Systems" },
  verbal_and_rhetoric: { id: "reading", title: "Verbal" },
  scientific_reasoning: { id: "science", title: "Science" },
} satisfies Record<DomainId, { id: string; title: string }>;

export type ResultAxis = { id: string; title: string; score: number | null; gradeLabel: string | null };

export type ResultMap = {
  token: string;
  version: 1 | 2;
  demoName?: string;
  sampled: number;
  signal: string | null;
  axes: ResultAxis[];
};

export function legacyResultMap(map: PublicSkillMap, grades?: Partial<Record<DomainId, string | null>>): ResultMap {
  return {
    token: map.token,
    version: 1,
    demoName: map.demoName,
    sampled: map.sampled,
    signal: map.signal ? legacyAxes[map.signal].id : null,
    axes: DOMAIN_ORDER.map(domain => ({ ...legacyAxes[domain], score: map.scores[domain], gradeLabel: grades?.[domain] ?? null })),
  };
}

export function sprintResultMap(map: SprintPublicMap | SprintResult): ResultMap {
  // jsonb key order is independent of the configured diagnostic subject order.
  const subjects = new Set([...starterSubjects.map(subject => subject.id), ...Object.keys(map.subjects)]);
  return {
    token: "token" in map ? map.token : "",
    version: 2,
    sampled: map.sampled,
    signal: map.signal,
    axes: [...subjects].flatMap(id => {
      if (!Object.hasOwn(map.subjects, id)) return [];
      const subject = map.subjects[id];
      return [{ id, title: subject.title, score: subject.score,
        gradeLabel: subject.grade === null ? null : formatGradeEquivalent(subject.grade) }];
    }),
  };
}

export function resultMapOverlay(primary: ResultMap, secondary: ResultMap | null) {
  const shared = new Map(secondary?.axes.map(axis => [axis.id, axis]));
  const axes = primary.axes.flatMap(axis => {
    const other = shared.get(axis.id);
    if (secondary && !other) return [];
    const title = primary.version === 1 && secondary?.version === 2 && other ? other.title : axis.title;
    return [{ id: axis.id, title, primary: axis, secondary: other }];
  });
  return { axes, mixed: secondary !== null && primary.version !== secondary.version };
}

export function radarValue(axis: ResultAxis) {
  if (axis.score === null) return 0;
  return Math.max(0.06, Math.min(100, axis.score) / 100);
}
