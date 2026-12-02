import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { MasteryHexChart } from "@/components/outclass/MasteryHexChart";
import { BadgeShowcase } from "@/components/outclass/gamification/BadgeMedal";
import { TactileLink } from "@/components/outclass/ui/TactileButton";
import { getOutclassHost } from "@/lib/outclass/auth";
import { anonymousMapName, mapImagePath, publicPeakLabel } from "@/lib/outclass/public-map";
import { getPublicMasteryMap } from "@/lib/outclass/public-map-store";
import { outclassPath, outclassRequestHostHeader } from "@/lib/outclass/routing";
import "./share.css";

type ShareProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ShareProps): Promise<Metadata> {
  const { slug } = await params;
  const map = await getPublicMasteryMap(slug);
  if (!map) notFound();
  const requestHeaders = await headers();
  const host = requestHeaders.get(outclassRequestHostHeader) ?? requestHeaders.get("host") ?? "";
  const local = /^localhost(?::\d+)?$/.test(host);
  const origin = local ? "http://" + host
    : /^[a-z0-9.-]+$/i.test(host) ? "https://" + host : "https://true-grade-level.vercel.app";
  const page = outclassPath("/share/" + slug, await getOutclassHost());
  const image = new URL(mapImagePath(slug), origin);
  const title = anonymousMapName(slug) + "’s 6-Axis Mastery Map";
  const description = `${publicPeakLabel(map.peakDelta)}. ${map.velocity} skills per week on Outclass.`;
  const alt = "Outclass mastery chart for Reading, Writing, Math, Science, Engineering, and Arts";
  return {
    title, description, robots: { index: false, follow: true },
    openGraph: { type: "website", url: new URL(page, origin), title, description, images: [{ url: image, width: 1200, height: 630, alt }] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image, alt }] },
  };
}

export default async function PublicMasteryMap({ params }: ShareProps) {
  const { slug } = await params;
  const [map, brandedHost] = await Promise.all([getPublicMasteryMap(slug), getOutclassHost()]);
  if (!map) notFound();
  return (
    <main className="oc-public-map">
      <p className="oc-public-map-owner">{anonymousMapName(slug)}</p>
      <h1>6-Axis Mastery Map</h1>
      <div className="oc-public-map-card">
        <MasteryHexChart grades={map.grades} />
        <dl>
          <div><dt>Peak grade delta</dt><dd>{publicPeakLabel(map.peakDelta)}</dd></div>
          <div><dt>Learning velocity</dt><dd>{map.velocity} skills/wk</dd></div>
        </dl>
      </div>
      <BadgeShowcase badges={map.showcase} />
      <TactileLink href={outclassPath("/onboarding", brandedHost)}>
        Map my 6 subjects <ArrowRight size={17} aria-hidden="true" />
      </TactileLink>
    </main>
  );
}
