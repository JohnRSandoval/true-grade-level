import { MAX_OUTCLASS_GRADE } from "./grades";

export const masteryChartCenter = { x: 200, y: 139 };
export const masteryChartRings = [5, 8, 12, 18];
export const masteryAxisLabels = [
  { top: "7%", left: "50%" }, { top: "28%", left: "81%" }, { top: "72%", left: "81%" },
  { top: "93%", left: "50%" }, { top: "72%", left: "19%" }, { top: "28%", left: "19%" },
] as const;

export function masteryRatio(grade: number | null) {
  return grade === null ? 0 : Math.max(0.06, grade / MAX_OUTCLASS_GRADE);
}

export function masteryPoint(axis: number, ratio: number) {
  const angle = axis * Math.PI / 3 - Math.PI / 2;
  return {
    x: masteryChartCenter.x + Math.cos(angle) * 95 * ratio,
    y: masteryChartCenter.y + Math.sin(angle) * 95 * ratio,
  };
}

export function masteryPolygon(ratios: number[]) {
  return ratios.map((ratio, axis) => {
    const { x, y } = masteryPoint(axis, ratio);
    return `${x},${y}`;
  }).join(" ");
}
