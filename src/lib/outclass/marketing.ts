import type { Metadata } from "next";
import { configuredOutclassUrl, isOutclassHost, outclassPath, trueGradeProductionOrigin } from "./routing";

function publicUrl(value: string | undefined, fallback: string) {
  try {
    const url = new URL(value || fallback);
    if (["http:", "https:"].includes(url.protocol) && !url.username && !url.password) return url;
  } catch {
    // Use the existing production domain when a deploy has no valid override.
  }
  return new URL(fallback);
}

export function marketingPath(path: string) {
  // Only the homepage moved. Auth cookies, acquisition records and app routes
  // still use the /outclass mount on the shared site.
  return path === "/" ? "/" : outclassPath(path, false);
}

// Keep public acquisition links and the free check on one first-party origin.
// Only upgrade the old pilot URL on the production deployment.
function marketingOrigin(url: URL) {
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === "production" && url.origin === trueGradeProductionOrigin) {
    url.hostname = "www.meetoutclass.com";
  }
  return url;
}

export function outclassCanonicalUrl(path: string, fallbackOrigin?: string) {
  const configured = configuredOutclassUrl(path);
  if (configured) return marketingOrigin(path === "/" ? new URL("/", configured) : configured).href;
  const origin = marketingOrigin(publicUrl(fallbackOrigin, trueGradeProductionOrigin));
  return new URL(isOutclassHost(origin.host) ? path : marketingPath(path), origin).href;
}

export function outclassImageUrl(path: string) {
  const origin = new URL(outclassCanonicalUrl("/")).origin;
  return origin + "/api/outclass/marketing-og?" + new URLSearchParams({ path });
}

export function outclassMetadata({ title, description, path, type = "website" }: {
  title: string; description: string; path: string; type?: "website" | "article";
}): Metadata {
  const url = outclassCanonicalUrl(path);
  const image = outclassImageUrl(path);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, type, siteName: "Outclass", images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image, alt: title }] },
  };
}

export const trueGradeLevelPath = "/true-grade-level";

export function trueGradeLevelUrl() {
  const site = publicUrl(process.env.NEXT_PUBLIC_SITE_URL, trueGradeProductionOrigin);
  // On a dedicated Outclass domain, /diagnostic is the signed-in assessment.
  return marketingOrigin(new URL(trueGradeLevelPath, isOutclassHost(site.host) ? trueGradeProductionOrigin : site));
}

export function trueGradeToolHref(ref: string) {
  return trueGradeLevelPath + "?" + new URLSearchParams({ from: "outclass", ref });
}

export function freeCheckPath(challenge?: string, ref?: string) {
  const params = new URLSearchParams();
  if (challenge) params.set("challenge", challenge);
  if (ref) {
    params.set("from", "outclass");
    params.set("ref", ref);
  }
  return params.size ? "/diagnostic?" + params : "/diagnostic";
}

export function trueGradeCheckHref(ref: string) {
  return new URL(freeCheckPath(undefined, ref), trueGradeLevelUrl()).href;
}
