import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SiteMark } from "@/components/outclass/marketing/SiteMark";
import { marketingPages } from "@/lib/outclass/marketing-registry";

export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path") ?? "/";
  const page = marketingPages.find(item => item.path === path);
  if (!page) return new Response("Page unavailable", { status: 404 });

  // ImageResponse needs the JPEG version of the site's WebP illustration.
  const sky = await readFile(join(process.cwd(), "public/outclass/site/flight-social.jpg"));
  const home = path === "/";
  const titleSize = page.title.length > 60 ? 46 : page.title.length > 35 ? 52 : 60;

  return new ImageResponse((
    <div style={{
      display: "flex", width: "100%", height: "100%", color: "#0e1c43",
      backgroundColor: "#eff6ff", flexDirection: "column", padding: "56px 62px",
    }}>
      <img alt="" src={"data:image/jpeg;base64," + sky.toString("base64")}
        width={1418} height={630} style={{ position: "absolute", left: 59, top: 0 }} />
      <div style={{
        display: "flex", position: "absolute", top: 0, left: 0, width: 1200, height: 630,
        backgroundImage: "linear-gradient(90deg, #f6faff 5%, #e9f2ff 26%, rgba(233,242,255,0) 62%)",
      }} />
      <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 40, fontWeight: 700, letterSpacing: -1.5, WebkitTextStroke: "1.4px #0e1c43" }}>
        <SiteMark />Outclass
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 550, flex: 1 }}>
        {home ? (
          <div style={{ display: "flex", flexDirection: "column", fontSize: 84, fontWeight: 700, lineHeight: 1.06, letterSpacing: -4 }}>
            <span style={{ WebkitTextStroke: "3px #0e1c43" }}>Build on what</span>
            <span style={{ color: "#3159f5", WebkitTextStroke: "3px #3159f5" }}>you know.</span>
            <svg width={350} height={24} viewBox="0 0 346 24" style={{ marginLeft: 40 }}>
              <path d="M4 21C79 5 242-6 336 8q11 2 8 8c-2 3-5 1-10 1C230 5 117 13 7 24Q-2 24 4 21" fill="#ffba30" />
            </svg>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontSize: 25, fontWeight: 700, color: "#2647d7" }}>{page.section}</div>
            <div style={{ fontSize: titleSize, fontWeight: 700, letterSpacing: -1.3, WebkitTextStroke: "1.4px #0e1c43", lineHeight: 1.1 }}>{page.title}</div>
          </div>
        )}
      </div>
      <div style={{ display: "flex", fontSize: 23, color: "#32486c" }}>Personalized learning across six subjects</div>
    </div>
  ), { width: 1200, height: 630 });
}
