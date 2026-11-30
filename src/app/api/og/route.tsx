import { ImageResponse } from "next/og";
import {
  compareProfiles,
  getGradeDeltaBadge,
  type DiagnosticResult,
} from "@/lib/irt";
import { DOMAIN_META, DOMAIN_ORDER } from "@/lib/questions";
import { getDemoProfiles, getDiagnosticSessionBySlug } from "@/lib/storage";

export const runtime = "nodejs";

function polarPoint(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number,
): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [
    Number((cx + radius * Math.cos(rad)).toFixed(1)),
    Number((cy + radius * Math.sin(rad)).toFixed(1)),
  ];
}

function buildPolygonPoints(
  scores: [number, number, number, number],
  cx: number,
  cy: number,
  maxR: number,
): { pointsAttr: string; coords: Array<[number, number]> } {
  const angles = [-90, 0, 90, 180];
  const coords = scores.map((score, i) => {
    const r = (Math.max(12, Math.min(100, score)) / 100) * maxR;
    return polarPoint(cx, cy, r, angles[i]);
  });
  const pointsAttr = coords.map(([x, y]) => `${x},${y}`).join(" ");
  return { pointsAttr, coords };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  const vsSlug = searchParams.get("vs");

  const demos = getDemoProfiles();
  let primary: DiagnosticResult = demos.maya;
  let secondary: DiagnosticResult | null = null;
  let isDefaultShowcase = !slug;

  if (slug) {
    const found = await getDiagnosticSessionBySlug(slug);
    if (found) {
      primary = found;
      isDefaultShowcase = false;
    }
  }

  if (vsSlug) {
    const foundVs = await getDiagnosticSessionBySlug(vsSlug);
    if (foundVs && foundVs.slug !== primary.slug) {
      secondary = foundVs;
    }
  }

  const comparison = secondary ? compareProfiles(primary, secondary) : null;

  const primaryScores: [number, number, number, number] = [
    primary.domainScores.quantitative_math.score,
    primary.domainScores.systems_and_cs.score,
    primary.domainScores.verbal_and_rhetoric.score,
    primary.domainScores.scientific_reasoning.score,
  ];

  const secondaryScores: [number, number, number, number] | null = secondary
    ? [
        secondary.domainScores.quantitative_math.score,
        secondary.domainScores.systems_and_cs.score,
        secondary.domainScores.verbal_and_rhetoric.score,
        secondary.domainScores.scientific_reasoning.score,
      ]
    : null;

  const svgSize = 316;
  const cx = 158;
  const cy = 158;
  const maxR = 128;

  const rings = [1.0, 0.7, 0.42].map((frac) =>
    buildPolygonPoints(
      [frac * 100, frac * 100, frac * 100, frac * 100],
      cx,
      cy,
      maxR,
    ).pointsAttr,
  );

  const polyA = buildPolygonPoints(primaryScores, cx, cy, maxR);
  const polyB = secondaryScores
    ? buildPolygonPoints(secondaryScores, cx, cy, maxR)
    : null;

  const firstA = primary.displayName.split(" ")[0] || primary.displayName;
  const firstB = secondary
    ? secondary.displayName.split(" ")[0] || secondary.displayName
    : "";

  const deltaA = comparison
    ? comparison.axisDeltas.find((d) => d.domain === comparison.aTeachesB)
    : null;
  const deltaB = comparison
    ? comparison.axisDeltas.find((d) => d.domain === comparison.bTeachesA)
    : null;

  const deltaBadge = getGradeDeltaBadge(primary);

  const headline = secondary
    ? `${firstA} vs. ${firstB}: Who's Further Ahead?`
    : isDefaultShowcase
      ? "Find Your True Grade Level."
      : primary.archetype.title;

  const subhead =
    secondary && deltaA && deltaB
      ? `${firstA} leads ${DOMAIN_META[deltaA.domain].shortLabel} (+${Math.max(1, deltaA.delta)}) · ${firstB} leads ${DOMAIN_META[deltaB.domain].shortLabel} (+${Math.max(1, -deltaB.delta)})`
      : isDefaultShowcase
        ? "Map your real level from Middle School to College in 3 minutes and challenge friends."
        : `${primary.displayName}'s 3-minute True Grade Level map — tap to overlay yours`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          background: "#080E1A",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "38px 48px",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          color: "#F8FAFC",
          position: "relative",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid rgba(148, 163, 184, 0.16)",
            paddingBottom: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "22px",
                height: "22px",
                borderRadius: "6px",
                background: "linear-gradient(135deg, #3B82F6 0%, #10B981 100%)",
                display: "flex",
              }}
            />
            <span
              style={{
                fontSize: "16px",
                fontWeight: 800,
                letterSpacing: "0.12em",
                color: "#FFFFFF",
              }}
            >
              TRUE GRADE LEVEL
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "7px 16px",
              borderRadius: "9999px",
              background: "rgba(16, 185, 129, 0.14)",
              border: "1px solid rgba(16, 185, 129, 0.42)",
              color: "#34D399",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            {secondary
              ? "FRIEND OVERLAY"
              : isDefaultShowcase
                ? "3-MINUTE ADAPTIVE SKILL CHECK"
                : deltaBadge}
          </div>
        </div>

        {/* Main 2-column RPG stat card */}
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            justifyContent: "space-between",
            gap: "36px",
            marginTop: "16px",
            marginBottom: "12px",
          }}
        >
          {/* Left column */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "596px",
              justifyContent: "space-between",
              height: "430px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              {/* Player legend or flex badge */}
              <div
                style={{
                  fontSize: "15px",
                  fontWeight: 600,
                  color: "#94A3B8",
                  marginBottom: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                {secondary ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                      <div
                        style={{
                          width: "10px",
                          height: "10px",
                          borderRadius: "9999px",
                          background: "#3B82F6",
                          display: "flex",
                        }}
                      />
                      <span style={{ color: "#93C5FD", fontWeight: 700 }}>
                        {primary.displayName}
                      </span>
                    </div>
                    <span style={{ color: "#64748B" }}>vs.</span>
                    <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                      <div
                        style={{
                          width: "10px",
                          height: "10px",
                          borderRadius: "9999px",
                          background: "#10B981",
                          display: "flex",
                        }}
                      />
                      <span style={{ color: "#6EE7B7", fontWeight: 700 }}>
                        {secondary.displayName}
                      </span>
                    </div>
                  </div>
                ) : isDefaultShowcase ? (
                  <span style={{ color: "#60A5FA", letterSpacing: "0.08em" }}>
                    MAP YOUR SKILL DNA
                  </span>
                ) : (
                  <span style={{ color: "#60A5FA" }}>
                    {primary.yearsAheadFlex
                      ? primary.yearsAheadFlex.headline
                      : primary.displayName}
                  </span>
                )}
              </div>

              <div
                style={{
                  fontSize: secondary ? "42px" : "48px",
                  fontWeight: 800,
                  lineHeight: 1.06,
                  letterSpacing: "-0.025em",
                  color: "#FFFFFF",
                  marginBottom: "12px",
                  display: "flex",
                }}
              >
                {headline}
              </div>

              <div
                style={{
                  fontSize: "18px",
                  lineHeight: 1.4,
                  color: "#CBD5E1",
                  display: "flex",
                }}
              >
                {subhead}
              </div>
            </div>

            {/* 4 Dark Domain Stat Tiles */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "20px",
              }}
            >
              {DOMAIN_ORDER.map((domainId) => {
                const dA = primary.domainScores[domainId];
                const dB = secondary?.domainScores[domainId];
                return (
                  <div
                    key={domainId}
                    style={{
                      width: "290px",
                      borderRadius: "16px",
                      border: "1px solid rgba(148, 163, 184, 0.16)",
                      background: "#111A2C",
                      padding: "14px 16px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#94A3B8",
                          letterSpacing: "0.04em",
                        }}
                      >
                        {dA.shortLabel.toUpperCase()}
                      </span>
                      <span
                        style={{
                          fontSize: "15px",
                          fontWeight: 700,
                          color: "#FFFFFF",
                          marginTop: "4px",
                        }}
                      >
                        {dB
                          ? `${dA.gradeEquivalent} / ${dB.gradeEquivalent}`
                          : dA.gradeEquivalent}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        gap: "4px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "24px",
                          fontWeight: 800,
                          color: "#60A5FA",
                        }}
                      >
                        {dA.score}
                      </span>
                      {dB ? (
                        <span
                          style={{
                            fontSize: "18px",
                            fontWeight: 700,
                            color: "#34D399",
                          }}
                        >
                          /{dB.score}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right column: Dark Glowing Radar Canvas */}
          <div
            style={{
              width: "476px",
              height: "430px",
              borderRadius: "24px",
              background: "#111827",
              border: "1px solid rgba(148, 163, 184, 0.18)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            {/* Top Axis Label */}
            <div
              style={{
                position: "absolute",
                top: "14px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: "#E2E8F0",
                }}
              >
                MATH
              </span>
              <span style={{ fontSize: "12px", color: "#60A5FA", fontWeight: 700 }}>
                {primary.domainScores.quantitative_math.gradeEquivalent}
              </span>
            </div>

            {/* Bottom Axis Label */}
            <div
              style={{
                position: "absolute",
                bottom: "14px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: "12px", color: "#60A5FA", fontWeight: 700 }}>
                {primary.domainScores.verbal_and_rhetoric.gradeEquivalent}
              </span>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: "#E2E8F0",
                }}
              >
                VERBAL
              </span>
            </div>

            {/* Left Axis Label */}
            <div
              style={{
                position: "absolute",
                left: "16px",
                top: "194px",
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
              }}
            >
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "#E2E8F0",
                }}
              >
                SCIENCE
              </span>
              <span style={{ fontSize: "11px", color: "#94A3B8", fontWeight: 600 }}>
                {primary.domainScores.scientific_reasoning.score}
                {secondary
                  ? ` / ${secondary.domainScores.scientific_reasoning.score}`
                  : ""}
              </span>
            </div>

            {/* Right Axis Label */}
            <div
              style={{
                position: "absolute",
                right: "16px",
                top: "194px",
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
              }}
            >
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "#E2E8F0",
                }}
              >
                SYSTEMS
              </span>
              <span style={{ fontSize: "11px", color: "#94A3B8", fontWeight: 600 }}>
                {primary.domainScores.systems_and_cs.score}
                {secondary ? ` / ${secondary.domainScores.systems_and_cs.score}` : ""}
              </span>
            </div>

            <svg
              width={svgSize}
              height={svgSize}
              viewBox={`0 0 ${svgSize} ${svgSize}`}
            >
              {/* Concentric grade-tier diamonds */}
              {rings.map((pts, idx) => (
                <polygon
                  key={idx}
                  points={pts}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.22)"
                  strokeWidth={idx === 0 ? "1.5" : "1"}
                  strokeDasharray={idx === 1 ? "4 3" : undefined}
                />
              ))}

              {/* Crosshairs */}
              <line
                x1={cx}
                y1={cy - maxR}
                x2={cx}
                y2={cy + maxR}
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth="1"
              />
              <line
                x1={cx - maxR}
                y1={cy}
                x2={cx + maxR}
                y2={cy}
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth="1"
              />

              {/* Secondary friend polygon (Emerald) */}
              {polyB ? (
                <polygon
                  points={polyB.pointsAttr}
                  fill="rgba(16, 185, 129, 0.22)"
                  stroke="#10B981"
                  strokeWidth="3"
                />
              ) : null}

              {/* Primary user polygon (Glowing Cobalt) */}
              <polygon
                points={polyA.pointsAttr}
                fill="rgba(59, 130, 246, 0.30)"
                stroke="#60A5FA"
                strokeWidth="3.5"
              />

              {/* Vertices */}
              {polyB?.coords.map(([x, y], i) => (
                <circle
                  key={`b-${i}`}
                  cx={x}
                  cy={y}
                  r="5.5"
                  fill="#10B981"
                  stroke="#080E1A"
                  strokeWidth="2"
                />
              ))}
              {polyA.coords.map(([x, y], i) => (
                <circle
                  key={`a-${i}`}
                  cx={x}
                  cy={y}
                  r="6"
                  fill="#3B82F6"
                  stroke="#080E1A"
                  strokeWidth="2"
                />
              ))}
            </svg>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(148, 163, 184, 0.14)",
            paddingTop: "12px",
            fontSize: "13px",
            color: "#64748B",
          }}
        >
          <span>Middle School to College · 4-Axis Adaptive Skill Check</span>
          <span style={{ color: "#60A5FA", fontWeight: 700 }}>
            Beat my shape — take the 3-min check →
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
