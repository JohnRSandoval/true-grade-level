import type { MetadataRoute } from "next";
import { outclassCanonicalUrl } from "./marketing";
import { outclassPath } from "./routing";

const privateRoutes = ["/dashboard", "/diagnostic", "/learn", "/review", "/auth", "/onboarding", "/login"];

export function outclassRobots(brandedHost: boolean): MetadataRoute.Robots {
  const prefixed = privateRoutes.map(path => outclassPath(path, false));
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: brandedHost ? [...privateRoutes, ...prefixed] : ["/admin", ...prefixed],
    },
    sitemap: new URL("/sitemap.xml", outclassCanonicalUrl("/")).href,
  };
}
