export const MIN_OUTCLASS_GRADE = 0;
export const MAX_OUTCLASS_GRADE = 18;
export const FIRST_COLLEGE_GRADE = 13;

function checkGrade(grade: number): void {
  if (!Number.isFinite(grade) || grade < MIN_OUTCLASS_GRADE || grade > MAX_OUTCLASS_GRADE) {
    throw new RangeError("Outclass grades must be within 0–18.");
  }
}

/** A fractional estimate stays in its current grade or college year until it crosses the next boundary. */
export function formatGradeEquivalent(gradeNum: number): string {
  checkGrade(gradeNum);
  const grade = Math.floor(gradeNum);
  if (grade === 0) return "Kindergarten";
  if (grade < FIRST_COLLEGE_GRADE) return `Grade ${grade}`;
  return `College Yr ${grade - FIRST_COLLEGE_GRADE + 1}`;
}

/** Grade is a starting prior. The diagnostic has room to move beyond it in either direction. */
export function gradeToPriorTheta(gradeNum: number): number {
  checkGrade(gradeNum);
  return (gradeNum - 9) / 3.6;
}
