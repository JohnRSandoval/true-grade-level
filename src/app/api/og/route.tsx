import { ImageResponse } from "next/og";
import { DOMAIN_META, DOMAIN_ORDER, type DomainId } from "@/lib/domains";
import { awaitingReveal, getPublicSkillMap, scoreAttempt, toSkillMap } from "@/lib/pilot-diagnostic";
import { pilotJson } from "@/lib/pilot-http";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readOwnedAttempt } from "@/lib/pilot-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AXES: Record<DomainId, string> = {
  quantitative_math: "Math",
  systems_and_cs: "Systems",
  verbal_and_rhetoric: "Verbal",
  scientific_reasoning: "Science",
};

function points(scores: Record<DomainId, number>) {
  return DOMAIN_ORDER.map((domain) => {
    const angle = DOMAIN_META[domain].axisAngleDeg * Math.PI / 180;
    const radius = Math.max(12, Math.min(100, scores[domain])) * 1.65;
    return `${250 + Math.cos(angle) * radius},${244 + Math.sin(angle) * radius}`;
  }).join(" ");
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const ownerId = query.get("private");
  const token = query.get("slug");
  const other = ownerId ? null : query.get("vs");

  const attempt = ownerId ? await readOwnedAttempt(ownerId, await getPilotOwner()) : null;
  const primary = ownerId
    ? attempt?.completed_at && !awaitingReveal(attempt) ? toSkillMap(scoreAttempt(attempt)) : null
    : await getPublicSkillMap(token ?? "demo-maya");
  if (!primary) return pilotJson({ error: "Skill map not found." }, 404);

  const secondary = other && other !== token ? await getPublicSkillMap(other) : null;
  const title = secondary ? "Compare skill maps" : token || ownerId ? "True Grade Level skill map" : "Your skills take different shapes";
  const caption = secondary
    ? "Two shapes from the same short check."
    : `${primary.sampled} questions sampled across four domains.`;
  const signal = primary.signal ? `Strongest signal · ${DOMAIN_META[primary.signal].shortLabel}` : "Early estimate across four domains";

  const labels = [
    { domain: "quantitative_math", left: 200, top: 45, centered: true },
    { domain: "systems_and_cs", left: 425, top: 232, centered: false },
    { domain: "verbal_and_rhetoric", left: 200, top: 430, centered: true },
    { domain: "scientific_reasoning", left: 20, top: 232, centered: false },
  ] as const;

  return new ImageResponse((
    <div style={{
      display: "flex", width: "100%", height: "100%", background: "#080E1A",
      color: "#f8fafc", padding: 54, alignItems: "center", justifyContent: "space-between",
    }}>
      <div style={{ display: "flex", flexDirection: "column", width: 525, justifyContent: "center" }}>
        <div style={{ fontSize: 23, fontWeight: 700, color: "#93c5fd" }}>TRUE GRADE LEVEL</div>
        <div style={{ fontSize: 62, fontWeight: 700, lineHeight: 1.05, marginTop: 24 }}>{title}</div>
        <div style={{ fontSize: 25, color: "#cbd5e1", marginTop: 20 }}>{caption}</div>
        <div style={{ fontSize: 21, color: "#a7f3d0", marginTop: 36 }}>
          {secondary ? "Blue · first map     Green · second map" : signal}
        </div>
      </div>
      <div style={{
        display: "flex", position: "relative", width: 505, height: 490,
        borderRadius: 24, border: "1px solid #334155", background: "#0f172a",
      }}>
        <svg width="500" height="488" viewBox="0 0 500 488">
          {[36, 68, 100].map((ring) => (
            <polygon key={ring} points={points({
              quantitative_math: ring, systems_and_cs: ring,
              verbal_and_rhetoric: ring, scientific_reasoning: ring,
            })} fill="none" stroke="#334155" strokeWidth="2" />
          ))}
          <line x1="85" y1="244" x2="415" y2="244" stroke="#334155" strokeWidth="2" />
          <line x1="250" y1="79" x2="250" y2="409" stroke="#334155" strokeWidth="2" />
          <polygon points={points(primary.scores)} fill="#3b82f6" fillOpacity="0.24" stroke="#60a5fa" strokeWidth="4" />
          {secondary && <polygon points={points(secondary.scores)} fill="#34d399" fillOpacity="0.18" stroke="#6ee7b7" strokeWidth="4" />}
        </svg>
        {labels.map(({ domain, left, top, centered }) => (
          <div key={domain} style={{
            display: "flex", position: "absolute", top, left,
            width: centered ? 100 : 70, justifyContent: centered ? "center" : "flex-start",
            fontSize: 15, color: "#cbd5e1",
          }}>{AXES[domain]}</div>
        ))}
      </div>
    </div>
  ), {
    width: 1200, height: 630,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      ...(ownerId ? { "Content-Disposition": 'attachment; filename="true-grade-level-map.png"' } : {}),
    },
  });
}
