import type { MetadataRoute } from "next";
import { outclassCanonicalUrl } from "./marketing";
import { outclassPath } from "./routing";

const privateRoutes = ["/admin", "/api/admin", "/dashboard", "/diagnostic", "/guardian", "/learn", "/review", "/auth", "/onboarding", "/login"];

export function outclassRobots(brandedHost: boolean): MetadataRoute.Robots {
  const prefixed = privateRoutes.map(path => outclassPath(path, false));
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [...new Set(["/admin", "/api/outclass/admin", ...(brandedHost ? privateRoutes : []), ...prefixed])],
    },
    sitemap: new URL("/sitemap.xml", outclassCanonicalUrl("/")).href,
  };
}
