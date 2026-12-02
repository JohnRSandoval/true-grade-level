import { ImageResponse } from "next/og";
import { marketingPages } from "@/lib/outclass/marketing-registry";

export function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path") ?? "/";
  const page = marketingPages.find(item => item.path === path);
  if (!page) return new Response("Page unavailable", { status: 404 });
  return new ImageResponse((
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "space-between",
      width: "100%", height: "100%", backgroundColor: "#0a1220", color: "#f4f8ff", padding: 63,
    }}>
      <div style={{ display: "flex", alignItems: "center", color: "#a6d5ff", fontWeight: 700, fontSize: 30 }}>
        <svg width="28" height="28" viewBox="0 0 28 28" style={{ marginRight: 11 }}>
          <circle cx="14" cy="14" r="11" fill="none" stroke="#a6d5ff" strokeWidth="2.5" />
          <circle cx="14" cy="14" r="3.2" fill="#a6d5ff" />
        </svg>
        Outclass.
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: 950, paddingBottom: 18 }}>
        <div style={{ color: "#a6d5ff", fontSize: 24 }}>{page.section}</div>
        <div style={{ fontSize: page.title.length > 74 ? 58 : 73, fontWeight: 700, lineHeight: 1.05, marginTop: 19 }}>
          {page.title}
        </div>
      </div>
      <div style={{ display: "flex", width: "100%", borderTop: "1px solid #324a67", paddingTop: 20, color: "#bdcee6", fontSize: 22 }}>
        Reading · Writing · Math · Science · Engineering · Arts
      </div>
    </div>
  ), { width: 1200, height: 630 });
}
