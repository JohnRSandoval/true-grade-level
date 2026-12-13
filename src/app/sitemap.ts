import type { MetadataRoute } from "next";
import { outclassCanonicalUrl, trueGradeLevelUrl } from "@/lib/outclass/marketing";
import { marketingPages } from "@/lib/outclass/marketing-registry";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = marketingPages.map(({ path, lastModified }) => ({
    url: outclassCanonicalUrl(path),
    ...(lastModified && { lastModified }),
  }));
  const tool = trueGradeLevelUrl();
  if (tool.origin === new URL(outclassCanonicalUrl("/")).origin) pages.push({ url: tool.href });
  return pages;
}
