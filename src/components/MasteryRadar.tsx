import { masteryAxisLabel, masteryChartCenter, masteryPoint, masteryPolygon } from "@/lib/outclass/mastery-chart";
import { radarValue, resultMapOverlay, type ResultAxis, type ResultMap } from "@/lib/sprint/result-map";
import styles from "./SprintEvidence.module.css";

const evidence = {
  preliminary: "Limited evidence",
  developing: "Growing evidence",
  supported: "Strong evidence",
};

function label(axis: ResultAxis, legacy: boolean) {
  if (axis.gradeLabel) return <>{axis.gradeLabel}
    {axis.confidence && <span className={styles.evidence}>{evidence[axis.confidence]}</span>}</>;
  if (legacy) return axis.score !== null ? Math.round(axis.score) + " on original scale" : "No estimate yet";
  return <span className={styles.evidence}>Insufficient evidence</span>;
}

export function MasteryRadar({ primary, secondary, primaryName }: {
  primary: ResultMap; secondary: ResultMap | null; primaryName: string;
}) {
  const { axes, mixed } = resultMapOverlay(primary, secondary);
  const count = axes.length;
  const secondaryName = secondary?.demoName ? secondary.demoName + "’s map" : "Friend’s map";
  const numberedAxes = count > 6 || axes.some(axis => axis.title.length > 15);
  const primaryRatios = axes.map(axis => radarValue(axis.primary));
  const secondaryRatios = axes.map(axis => axis.secondary ? radarValue(axis.secondary) : 0);
  function series(ratios: number[], className: string) {
    if (!ratios.some(Boolean)) return null;
    return <g className={className}>
      {ratios.every(Boolean) && <polygon vectorEffect="non-scaling-stroke" points={masteryPolygon(ratios)} />}
      {ratios.map((ratio, index) => {
        if (!ratio) return null;
        const point = masteryPoint(index, ratio, count);
        return <circle key={axes[index].id} cx={point.x} cy={point.y} r="4.5" />;
      })}
    </g>;
  }

  if (!count) return <p className="text-sm text-slate-600">The maps have no subjects in common.</p>;

  return (
    <figure className="sprint-radar" aria-label={secondary ? "Comparison of shared subjects" : "Estimated levels by subject"}>
      {secondary && <figcaption className="sprint-radar-legend">
        <span className="text-blue-700">{primaryName}</span>
        <span className="text-emerald-800">{secondaryName}</span>
        {mixed && <span>Only subjects in both checks are shown.</span>}
      </figcaption>}
      {count >= 3 && (primaryRatios.some(Boolean) || secondaryRatios.some(Boolean)) && <div className="sprint-radar-shape" aria-hidden="true">
        <svg viewBox="0 0 400 278">
          {[0.33, 0.66, 1].map(ring => <polygon key={ring} className="sprint-radar-grid"
            points={masteryPolygon(axes.map(() => ring))} />)}
          {axes.map(({ id }, index) => {
            const point = masteryPoint(index, 1, count);
            return <line key={id} className="sprint-radar-grid"
              x1={masteryChartCenter.x} y1={masteryChartCenter.y} x2={point.x} y2={point.y} />;
          })}
          {series(secondaryRatios, "sprint-radar-secondary")}
          {series(primaryRatios, "sprint-radar-primary")}
        </svg>
        {axes.map(({ id, title }, index) => (
          <span key={id} className="sprint-radar-axis" style={masteryAxisLabel(index, count)}>
            {numberedAxes ? index + 1 : title}
          </span>
        ))}
      </div>}
      <dl className={`sprint-radar-grades ${styles.levels}`} data-compare={Boolean(secondary)}>
        {axes.map((axis, index) => (
          <div key={axis.id}>
            <dt>{numberedAxes && count >= 3 ? `${index + 1}. ` : ""}{axis.title}</dt>
            <dd className="text-blue-700">
              {secondary && <span className={styles.owner}>{primaryName}</span>}{label(axis.primary, primary.version === 1)}
            </dd>
            {axis.secondary && secondary && <dd className="text-emerald-800">
              <span className={styles.owner}>{secondaryName}</span>{label(axis.secondary, secondary.version === 1)}
            </dd>}
          </div>
        ))}
      </dl>
    </figure>
  );
}
