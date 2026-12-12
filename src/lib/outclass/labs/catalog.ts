export const labs = [
  {
    key: "fractions",
    title: "Fraction strips",
    question: "Can two different cuts make the same share?",
    skills: ["math-equivalent-fractions", "math-fractions", "math-fraction-units"],
  },
  {
    key: "area",
    title: "Garden designer",
    question: "How much can you grow with a fixed length of fence?",
    skills: ["math-rectangle-area", "math-perimeter", "math-multiplication-arrays"],
  },
  {
    key: "slope",
    title: "Line studio",
    question: "Can one straight line pass through both markers?",
    skills: ["math-slope", "math-linear-graphs"],
  },
  {
    key: "equations",
    title: "Balance puzzle",
    question: "How heavy is one mystery box?",
    skills: ["math-equations"],
  },
  {
    key: "probability",
    title: "Spin experiments",
    question: "Will the wheel land on a star as often as you expect?",
    skills: ["math-simple-probability"],
  },
  {
    key: "data",
    title: "Mean and median",
    question: "Can you shift the mean without moving the median?",
    skills: ["math-mean", "math-median"],
  },
] as const;

export type Lab = (typeof labs)[number];
export type LabKey = Lab["key"];

export function labForSkill(slug: string): LabKey | undefined {
  return labs.find(lab => lab.skills.some(skill => skill === slug))?.key;
}
