import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { MasteryHexChart } from "@/components/outclass/MasteryHexChart";
import { BadgeShowcase } from "@/components/outclass/gamification/BadgeMedal";
import { TactileLink } from "@/components/outclass/ui/TactileButton";
import { getOutclassHost } from "@/lib/outclass/auth";
import { outclassCanonicalUrl } from "@/lib/outclass/marketing";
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
  const local = /^(?:(?:[a-z0-9-]+\.)*localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
  const fallbackOrigin = /^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::\d{1,5})?$/i.test(host)
    ? (local ? "http://" : "https://") + host : undefined;
  const url = outclassCanonicalUrl("/share/" + slug, fallbackOrigin);
  const image = new URL(mapImagePath(slug), url);
  const title = anonymousMapName(slug) + "’s Skill map";
  const description = `${publicPeakLabel(map.peakDelta, map.subjects)}. ${map.velocity} skills per week on Outclass.`;
  const alt = "Outclass mastery by subject";
  return {
    title, description, robots: { index: false, follow: true }, alternates: { canonical: url },
    openGraph: { type: "website", url, title, description, images: [{ url: image, width: 1200, height: 630, alt }] },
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
      <h1>Skill map</h1>
      <div className="oc-public-map-card">
        <MasteryHexChart grades={map.grades} subjects={map.subjects} />
        <dl>
          <div><dt>Best result vs. starting grade</dt><dd>{publicPeakLabel(map.peakDelta, map.subjects)}</dd></div>
          <div><dt>Skills improved</dt><dd>{map.velocity} per week</dd></div>
        </dl>
      </div>
      <BadgeShowcase badges={map.showcase} />
      <TactileLink href={outclassPath("/onboarding", brandedHost)}>
        Map my skills <ArrowRight size={17} aria-hidden="true" />
      </TactileLink>
    </main>
  );
}
