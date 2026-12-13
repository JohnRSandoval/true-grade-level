import { DOMAIN_ORDER, type DomainId } from "../domains";
import { FIRST_COLLEGE_GRADE, formatGradeEquivalent } from "../outclass/grades";
import { starterSubjects } from "../outclass/subjects";
import type { PublicSkillMap } from "../pilot-types";
import type { SprintPublicMap, SprintResult } from "./contract";

const legacyAxes = {
  quantitative_math: { id: "math", title: "Math" },
  systems_and_cs: { id: "engineering", title: "Systems" },
  verbal_and_rhetoric: { id: "reading", title: "Verbal" },
  scientific_reasoning: { id: "science", title: "Science" },
} satisfies Record<DomainId, { id: string; title: string }>;

type Summary = SprintPublicMap["subjects"][string];
export type ResultAxis = {
  id: string;
  title: string;
  score: number | null;
  gradeLabel: string | null;
  confidence?: Summary["confidence"];
};

function estimatedLevel({ grade, range }: Summary) {
  if (grade === null) return null;
  if (!range) return formatGradeEquivalent(grade);
  const [low, high] = range.map(Math.floor);
  if (low === high) return "About " + formatGradeEquivalent(low);
  if (low >= FIRST_COLLEGE_GRADE) return `College years ${low - FIRST_COLLEGE_GRADE + 1}–${high - FIRST_COLLEGE_GRADE + 1}`;
  if (high < FIRST_COLLEGE_GRADE) return low === 0 ? "K–Grade " + high : `Grades ${low}–${high}`;
  return (low === 0 ? "K" : formatGradeEquivalent(low)) + " to " + formatGradeEquivalent(high);
}

// A point estimate alone cannot rank two subjects with overlapping ranges.
function distinctSignal({ signal, subjects }: SprintPublicMap | SprintResult) {
  const best = signal && subjects[signal];
  if (!best || best.confidence !== "supported" || best.grade === null || !best.range) return null;
  const floor = Math.floor(best.range[0]);
  const others = Object.values(subjects).filter(subject => subject !== best && subject.grade !== null);
  return others.length && others.every(subject => subject.range && Math.floor(subject.range[1]) < floor) ? signal : null;
}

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
    signal: distinctSignal(map),
    axes: [...subjects].flatMap(id => {
      if (!Object.hasOwn(map.subjects, id)) return [];
      const subject = map.subjects[id];
      return [{ id, title: subject.title, score: subject.grade === null ? null : subject.score,
        gradeLabel: estimatedLevel(subject),
        ...(subject.grade !== null && subject.confidence ? { confidence: subject.confidence } : {}) }];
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
