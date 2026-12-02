import { subjectIds } from "./generation/schemas";
import type { OutclassSubjectId } from "./types";

export type SubjectOption<Id extends string = string> = { id: Id; title: string };

export const subjectLabels = {
  reading: "Reading", writing: "Writing", math: "Math", science: "Science", engineering: "Engineering", arts: "Arts",
} as const;

export const starterSubjects: readonly SubjectOption<OutclassSubjectId>[] = subjectIds.map(id => ({ id, title: subjectLabels[id] }));

export function isAssessedSubject(id: string): id is OutclassSubjectId {
  return Object.hasOwn(subjectLabels, id);
}

export function assessmentSubjects(subjects: readonly SubjectOption[]): SubjectOption<OutclassSubjectId>[] {
  return subjects.filter((subject): subject is SubjectOption<OutclassSubjectId> => isAssessedSubject(subject.id));
}

export function outclassSubjectTitle(subjects: readonly SubjectOption[], id: string) {
  return subjects.find(subject => subject.id === id)?.title ?? (isAssessedSubject(id) ? subjectLabels[id] : id);
}
