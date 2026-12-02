import { ImageResponse } from "next/og";
import { subjectIds } from "@/lib/outclass/generation/schemas";
import { MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { masteryChartCenter as center, masteryChartRings, masteryPoint, masteryPolygon, masteryRatio } from "@/lib/outclass/mastery-chart";
import { subjectLabels } from "@/lib/outclass/onboarding";
import { anonymousMapName, publicPeakLabel } from "@/lib/outclass/public-map";
import { getPublicMasteryMap } from "@/lib/outclass/public-map-store";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const labels = [[250, 80], [425, 174], [425, 294], [250, 388], [75, 294], [75, 174]];
const metals = { bronze: "#eaba9d", silver: "#c3d9f5", gold: "#f7d58b", iridescent: "#acf2dc" };

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const slug = query.get("slug") ?? "";
  const map = await getPublicMasteryMap(slug);
  if (!map) return new Response("Map unavailable", { status: 404, headers: noStore });
  const ratios = subjectIds.map(subject => masteryRatio(map.grades[subject]));

  return new ImageResponse((
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", backgroundColor: "#0a111e",
      color: "#f3f7ff", padding: "35px 58px 29px" }}>
      <div style={{ display: "flex", height: 51, alignItems: "center", fontSize: 28, fontWeight: 700, color: "#a9d4ff" }}>Outclass.</div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 510 }}>
          <div style={{ fontSize: 24, color: "#a7bddb" }}>{anonymousMapName(slug)}</div>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 700, lineHeight: 1.05, marginTop: 12 }}>6-Axis</div>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 700, lineHeight: 1.05 }}>Mastery Map</div>
          <div style={{ display: "flex", flexDirection: "column", alignSelf: "flex-start", padding: "11px 17px",
            background: "#123054", borderRadius: 8, marginTop: 26 }}>
            <div style={{ fontSize: 17, color: "#bdcde4" }}>Peak grade delta</div>
            <div style={{ fontSize: 25, color: "#b4dbff", fontWeight: 700 }}>{publicPeakLabel(map.peakDelta)}</div>
          </div>
          <div style={{ fontSize: 17, color: "#bdcde4", marginTop: 22 }}>Learning velocity</div>
          <div style={{ fontSize: 27, fontWeight: 700 }}>{`${map.velocity} skills/wk`}</div>
          {map.showcase.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 21 }}>
            <div style={{ fontSize: 17, color: "#bdcde4" }}>Showcase badges</div>
            {map.showcase.map(badge => <div key={badge.id} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 18, color: metals[badge.rarity] }}>
              <div style={{ display: "flex", width: 8, height: 8, borderRadius: 2, backgroundColor: metals[badge.rarity] }} />
              {badge.title}
            </div>)}
          </div>}
        </div>
        <div style={{ display: "flex", width: 500, height: 490, position: "relative", borderRadius: 16, background: "#101c2f" }}>
          <svg width="500" height="348" viewBox="0 0 400 278" style={{ position: "absolute", top: 71, left: 0 }}>
            {masteryChartRings.map(grade => <polygon key={grade} points={masteryPolygon(subjectIds.map(() => grade / MAX_OUTCLASS_GRADE))}
              fill="none" stroke="#405c80" strokeWidth="1.5" />)}
            {subjectIds.map((subject, index) => {
              const point = masteryPoint(index, 1);
              return <line key={subject} x1={center.x} y1={center.y} x2={point.x} y2={point.y} stroke="#405c80" />;
            })}
            <polygon points={masteryPolygon(ratios)} fill="#347cff" fillOpacity="0.25" stroke="#518bda" strokeOpacity="0.6" strokeWidth="7" />
            <polygon points={masteryPolygon(ratios)} fill="none" stroke="#92c6ff" strokeWidth="2.5" />
            {subjectIds.map((subject, index) => {
              const point = masteryPoint(index, ratios[index]);
              return map.grades[subject] === null ? null : <circle key={subject} cx={point.x} cy={point.y} r="4" fill="#b8e6ff" />;
            })}
          </svg>
          {subjectIds.map((subject, index) => (
            <div key={subject} style={{ display: "flex", position: "absolute", top: labels[index][1],
              left: labels[index][0] - 67, width: 134, justifyContent: "center", fontSize: 18,
              color: "#d9e8fa", fontWeight: 700 }}>{subjectLabels[subject]}</div>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", height: 26, alignItems: "center", fontSize: 24, color: "#a9d4ff" }}>Map your 6 subjects on Outclass →</div>
    </div>
  ), {
    width: 1200, height: 630,
    headers: {
      ...noStore,
      ...(query.get("download") === "1" ? { "Content-Disposition": 'attachment; filename="outclass-mastery-map.png"' } : {}),
    },
  });
}
