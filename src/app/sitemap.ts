import type { MetadataRoute } from "next";
import { outclassCanonicalUrl } from "@/lib/outclass/marketing";
import { marketingPages } from "@/lib/outclass/marketing-registry";

export default function sitemap(): MetadataRoute.Sitemap {
  return marketingPages.map(({ path, lastModified }) => ({
    url: outclassCanonicalUrl(path),
    ...(lastModified && { lastModified }),
  }));
}
