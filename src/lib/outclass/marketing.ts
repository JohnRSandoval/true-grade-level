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
  return outclassPath(path, false);
}

export function outclassCanonicalUrl(path: string, fallbackOrigin?: string) {
  const configured = configuredOutclassUrl(path);
  if (configured) return configured.href;
  const origin = publicUrl(fallbackOrigin, trueGradeProductionOrigin);
  return new URL(outclassPath(path, isOutclassHost(origin.host)), origin).href;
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

export function trueGradeCheckHref(ref: string) {
  const site = publicUrl(process.env.NEXT_PUBLIC_SITE_URL, trueGradeProductionOrigin);
  const check = new URL("/diagnostic", site);
  check.search = new URLSearchParams({ from: "outclass", ref }).toString();
  return check.href;
}
