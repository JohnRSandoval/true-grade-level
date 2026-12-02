import { ImageResponse } from "next/og";
import { formatGradeEquivalent, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { masteryChartCenter as center, masteryChartRings, masteryPoint, masteryPolygon, masteryRatio } from "@/lib/outclass/mastery-chart";
import { anonymousMapName, publicPeakLabel } from "@/lib/outclass/public-map";
import { getPublicMasteryMap } from "@/lib/outclass/public-map-store";
import { starterSubjects } from "@/lib/outclass/subjects";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const metals = { bronze: "#eaba9d", silver: "#c3d9f5", gold: "#f7d58b", iridescent: "#acf2dc" };

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const slug = query.get("slug") ?? "";
  const map = await getPublicMasteryMap(slug);
  if (!map) return new Response("Map unavailable", { status: 404, headers: noStore });
  const ratios = map.subjects.map(({ id }) => masteryRatio(map.grades[id]));
  const count = map.subjects.length;
  const showRadar = count >= 3;
  const useLegend = !showRadar || count > starterSubjects.length || map.subjects.some(subject => subject.title.length > 18);
  const chartTop = useLegend ? 18 : 71;

  return new ImageResponse((
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", backgroundColor: "#0a111e",
      color: "#f3f7ff", padding: "35px 58px 29px" }}>
      <div style={{ display: "flex", height: 51, alignItems: "center", fontSize: 28, fontWeight: 700, color: "#a9d4ff" }}>Outclass.</div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 510 }}>
          <div style={{ fontSize: 24, color: "#a7bddb" }}>{anonymousMapName(slug)}</div>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 700, lineHeight: 1.05, marginTop: 12 }}>Mastery Map</div>
          <div style={{ display: "flex", flexDirection: "column", alignSelf: "flex-start", padding: "11px 17px",
            background: "#123054", borderRadius: 8, marginTop: 26 }}>
            <div style={{ fontSize: 17, color: "#bdcde4" }}>Peak grade delta</div>
            <div style={{ fontSize: 25, color: "#b4dbff", fontWeight: 700 }}>{publicPeakLabel(map.peakDelta, map.subjects)}</div>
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
          {showRadar && <svg width="500" height="348" viewBox="0 0 400 278" style={{ position: "absolute", top: chartTop, left: 0 }}>
            {masteryChartRings.map(grade => <polygon key={grade} points={masteryPolygon(map.subjects.map(() => grade / MAX_OUTCLASS_GRADE))}
              fill="none" stroke="#405c80" strokeWidth="1.5" />)}
            {map.subjects.map(({ id }, index) => {
              const point = masteryPoint(index, 1, count);
              return <line key={id} x1={center.x} y1={center.y} x2={point.x} y2={point.y} stroke="#405c80" />;
            })}
            <polygon points={masteryPolygon(ratios)} fill="#347cff" fillOpacity="0.25" stroke="#518bda" strokeOpacity="0.6" strokeWidth="7" />
            <polygon points={masteryPolygon(ratios)} fill="none" stroke="#92c6ff" strokeWidth="2.5" />
            {map.subjects.map(({ id }, index) => {
              const point = masteryPoint(index, ratios[index], count);
              return map.grades[id] == null ? null : <circle key={id} cx={point.x} cy={point.y} r="4" fill="#b8e6ff" />;
            })}
          </svg>}
          {useLegend ? <div style={{ display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center",
            gap: 10, padding: 12, width: 500, position: "absolute", top: showRadar ? 347 : 40, bottom: showRadar ? 12 : 40 }}>
            {map.subjects.map(({ id, title }) => {
              const grade = map.grades[id];
              return <div key={id} style={{ display: "flex", gap: 5, color: "#d9e8fa", fontSize: 16 }}>
                {showRadar || grade == null ? title : title + " " + formatGradeEquivalent(grade)}
              </div>;
            })}
          </div> : map.subjects.map(({ id, title }, index) => {
            const label = masteryPoint(index, 1.44, count);
            return <div key={id} style={{ display: "flex", position: "absolute", top: chartTop + label.y * 1.25 - 10,
              left: label.x * 1.25 - 67, width: 134, justifyContent: "center", fontSize: 18,
              color: "#d9e8fa", fontWeight: 700 }}>{title}</div>;
          })}
        </div>
      </div>
      <div style={{ display: "flex", height: 26, alignItems: "center", fontSize: 24, color: "#a9d4ff" }}>Map your skills on Outclass →</div>
    </div>
  ), {
    width: 1200, height: 630,
    headers: {
      ...noStore,
      ...(query.get("download") === "1" ? { "Content-Disposition": 'attachment; filename="outclass-mastery-map.png"' } : {}),
    },
  });
}
