import { ImageResponse } from "next/og";
import { masteryChartCenter, masteryPoint, masteryPolygon } from "@/lib/outclass/mastery-chart";
import { awaitingReveal, scoreAttempt, toSkillMap } from "@/lib/pilot-diagnostic";
import { pilotJson } from "@/lib/pilot-http";
import { getPilotOwner } from "@/lib/pilot-owner";
import { ATTEMPT_ID } from "@/lib/pilot-storage";
import { legacyResultMap, radarValue, resultMapOverlay, sprintResultMap, type ResultMap } from "@/lib/sprint/result-map";
import { getOwnedCheckAttempt, getPublicCheckResult } from "@/lib/sprint/result-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function privateMap(id: string): Promise<ResultMap | null> {
  if (!ATTEMPT_ID.test(id)) return null;
  const owner = await getPilotOwner();
  if (!owner) return null;
  const { legacy, sprint } = await getOwnedCheckAttempt(id, owner);
  if (sprint) return sprint.completed_at && sprint.result_json ? sprintResultMap(sprint.result_json) : null;
  if (legacy) return legacy.completed_at && !awaitingReveal(legacy) ? legacyResultMap(toSkillMap(scoreAttempt(legacy))) : null;
  return null;
}

function CardRadar({ primary, secondary }: { primary: ResultMap; secondary: ResultMap | null }) {
  const compared = resultMapOverlay(primary, secondary);
  const { axes } = compared.axes.length > 0 ? compared : resultMapOverlay(primary, null);
  const count = axes.length;
  const showRadar = count >= 3;
  const numbered = count > 6 || axes.some(axis => axis.title.length > 15);
  const chartTop = numbered ? 18 : 57;
  const displayedAxes = axes.slice(0, 15);
  const first = axes.map(axis => radarValue(axis.primary));
  const second = axes.map(axis => axis.secondary ? radarValue(axis.secondary) : 0);

  function shape(ratios: number[], fill: string, stroke: string) {
    if (!ratios.some(Boolean)) return null;
    const points = masteryPolygon(ratios);
    return <g>
      <polygon points={points} fill="none" stroke={stroke} strokeWidth="11" strokeOpacity="0.11" />
      <polygon points={points} fill={fill} fillOpacity="0.28" stroke={stroke} strokeWidth="3.2" />
      {ratios.map((ratio, index) => {
        if (!ratio) return null;
        const point = masteryPoint(index, ratio, count);
        return <circle key={axes[index].id} cx={point.x} cy={point.y} r="4" fill={stroke} />;
      })}
    </g>;
  }

  return <div style={{ display: "flex", position: "relative", width: 530, height: 490,
    borderRadius: 18, border: "1px solid #2c425f", background: "#101d31" }}>
    {showRadar && <svg width="500" height="348" viewBox="0 0 400 278"
      style={{ position: "absolute", top: chartTop, left: 15 }}>
      {[0.33, 0.66, 1].map(level => <polygon key={level} points={masteryPolygon(axes.map(() => level))}
        fill="none" stroke="#405677" strokeWidth="1.4" />)}
      {axes.map(({ id }, index) => {
        const end = masteryPoint(index, 1, count);
        return <line key={id} x1={masteryChartCenter.x} y1={masteryChartCenter.y} x2={end.x} y2={end.y} stroke="#405677" />;
      })}
      {shape(second, "#329f7f", "#79deb9")}
      {shape(first, "#387fd9", "#82bffa")}
    </svg>}
    {showRadar && axes.map(({ id, title }, index) => {
      const center = masteryPoint(index, 1.4, count);
      return <div key={id} style={{ position: "absolute", display: "flex", alignItems: "center", justifyContent: "center",
        left: 15 + center.x * 1.25 - 57, top: chartTop + center.y * 1.25 - 10, width: 114, height: 20,
        color: "#e5eefc", fontSize: 16, fontWeight: 700 }}>
        {numbered ? String(index + 1) : title}
      </div>;
    })}
    {(!showRadar || numbered) && <div style={{ display: "flex", flexWrap: "wrap", width: 492,
      position: "absolute", left: 19, top: showRadar ? 379 : 90 }}>
      {displayedAxes.map(({ id, title, primary: value }, index) => <div key={id} style={{
        display: "flex", width: 164, height: 18, alignItems: "center", color: "#d5e4fb", fontSize: 13 }}>
        {showRadar ? `${index + 1}. ${title.length > 22 ? title.slice(0, 21) + "…" : title}`
          : [title, value.gradeLabel].filter(Boolean).join(" ")}
      </div>)}
      {count > displayedAxes.length && <div style={{ display: "flex", color: "#a9bfdc", fontSize: 13 }}>
        {`+${count - displayedAxes.length} more subjects`}
      </div>}
    </div>}
  </div>;
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const ownerId = query.get("private");
  const token = query.get("slug");
  const other = query.get("vs");
  const [primary, secondary] = await Promise.all([
    ownerId ? privateMap(ownerId) : getPublicCheckResult(token ?? "demo-maya").then(result => result?.map ?? null),
    other && other !== token ? getPublicCheckResult(other).then(result => result?.map ?? null) : null,
  ]);
  if (!primary) return pilotJson({ error: "Skill map not found." }, 404);

  const overlay = resultMapOverlay(primary, secondary);
  const title = secondary ? "Compare skill maps" : token || ownerId ? "3-minute skill map" : "Your skills take different shapes";
  const caption = secondary
    ? overlay.axes.length ? `Two maps across ${overlay.axes.length} shared subjects.` : "The maps have no subjects in common."
    : `${primary.sampled} questions sampled across ${primary.axes.length} subjects.`;
  const strongest = primary.axes.find(axis => axis.id === primary.signal);

  return new ImageResponse((
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%",
      background: "#080e1a", color: "#f2f6ff", padding: "42px 52px 34px" }}>
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 495, justifyContent: "center" }}>
          <div style={{ display: "flex", fontSize: 27, fontWeight: 700, color: "#9ac6ff" }}>Outclass.</div>
          <div style={{ display: "flex", fontSize: 57, fontWeight: 700, lineHeight: 1.02, marginTop: 17 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 23, color: "#bfcee5", marginTop: 20 }}>{caption}</div>
          {secondary && overlay.axes.length > 0 ? <div style={{ display: "flex", gap: 22, fontSize: 17, fontWeight: 650, marginTop: 24 }}>
            <span style={{ color: "#82bffa" }}>Blue · First map</span>
            <span style={{ color: "#79deb9" }}>Mint · Friend’s map</span>
          </div> : strongest && <div style={{ display: "flex", fontSize: 19, color: "#79deb9", marginTop: 24 }}>
            {strongest.title + " showed the strongest signal."}
          </div>}
        </div>
        <CardRadar primary={primary} secondary={secondary} />
      </div>
      <div style={{ display: "flex", height: 36, alignItems: "center", color: "#a9d4ff", fontSize: 21, fontWeight: 600 }}>
        Free 3-min check by Outclass · Beat my shape →
      </div>
    </div>
  ), {
    width: 1200, height: 630,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      ...(ownerId || query.get("download") === "1" ? { "Content-Disposition": 'attachment; filename="outclass-3-minute-check.png"' } : {}),
    },
  });
}
