import type { SubjectGrades } from "./dashboard";
import { formatGradeEquivalent } from "./grades";
import { outclassSubjectTitle, type SubjectOption } from "./subjects";

export function rankedPlacements(grades: SubjectGrades) {
  return Object.entries(grades).flatMap(([subject, grade]) =>
    grade !== null && Number.isFinite(grade) && grade >= 0 && grade <= 18 ? [{ subject, grade }] : [])
    .sort((a, b) => b.grade - a.grade || a.subject.localeCompare(b.subject));
}

export function mapNudge(grades: SubjectGrades, subjects: readonly SubjectOption[]) {
  const ranked = rankedPlacements(grades);
  const peak = ranked[0];
  if (!peak) return "Let’s find your first strength. Start with a baseline and we’ll map it together.";
  const low = ranked[ranked.length - 1];
  const strength = outclassSubjectTitle(subjects, peak.subject);
  if (low.grade === peak.grade) return `Ready to build on your ${strength} skills?`;
  return `Let’s use your ${formatGradeEquivalent(peak.grade)} ${strength} strength to explore ${formatGradeEquivalent(low.grade)} ${outclassSubjectTitle(subjects, low.subject)}.`;
}
