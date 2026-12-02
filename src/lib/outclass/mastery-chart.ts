import { MAX_OUTCLASS_GRADE } from "./grades";

export const masteryChartCenter = { x: 200, y: 139 };
export const masteryChartRings = [5, 8, 12, 18];
function axisAngle(index: number, count: number) {
  return index * 2 * Math.PI / count - Math.PI / 2;
}

export function masteryAxisLabel(index: number, count: number) {
  const angle = axisAngle(index, count);
  return { top: `${50 + Math.sin(angle) * 43}%`, left: `${50 + Math.cos(angle) * 36}%` };
}

export function masteryRatio(grade: number | null | undefined) {
  return grade == null ? 0 : Math.max(0.06, grade / MAX_OUTCLASS_GRADE);
}

export function masteryPoint(axis: number, ratio: number, count: number) {
  const angle = axisAngle(axis, count);
  return {
    x: masteryChartCenter.x + Math.cos(angle) * 95 * ratio,
    y: masteryChartCenter.y + Math.sin(angle) * 95 * ratio,
  };
}

export function masteryPolygon(ratios: readonly number[]) {
  return ratios.map((ratio, axis) => {
    const { x, y } = masteryPoint(axis, ratio, ratios.length);
    return `${x},${y}`;
  }).join(" ");
}
