import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { middleware } from "./middleware";
import sitemap from "./app/sitemap";
import { freeCheckPath, marketingPath, outclassCanonicalUrl, trueGradeCheckHref, trueGradeToolHref } from "./lib/outclass/marketing";

const shared = "true-grade-level.vercel.app";
const branded = "outclass.example.org";

function visit(path: string, host = shared) {
  return middleware(new NextRequest("https://" + host + path, { headers: { host } }));
}

afterEach(() => vi.unstubAllEnvs());

describe("Outclass public homepage", () => {
  it("keeps production acquisition and the assessment on the analytics host", () => {
    vi.stubEnv("NEXT_PUBLIC_VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://" + shared);
    vi.stubEnv("NEXT_PUBLIC_OUTCLASS_URL", "https://" + shared + "/outclass");
    expect(trueGradeCheckHref("home-check")).toBe("https://www.meetoutclass.com/diagnostic?from=outclass&ref=home-check");
    expect(outclassCanonicalUrl("/")).toBe("https://www.meetoutclass.com/");
    const urls = sitemap().map(page => page.url);
    expect(urls).toContain("https://www.meetoutclass.com/true-grade-level");
    expect(urls.some(url => url.includes("/download"))).toBe(false);
  });

  it.each([shared, branded])("serves the landing page at the root and redirects the old URL on %s", async host => {
    const response = await visit("/?utm_source=poster", host);
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.has("x-middleware-rewrite")).toBe(false);
    expect(response.headers.has("location")).toBe(false);
    const legacy = await visit("/outclass?utm_source=poster", host);
    expect(legacy.status).toBe(308);
    expect(legacy.headers.get("location")).toBe("https://" + host + "/?utm_source=poster");
  });

  it("keeps nested routes, assets and the public diagnostic on their existing paths", async () => {
    for (const path of ["/outclass/login", "/outclass/site/flight.webp", "/outclass/blog", "/true-grade-level", "/diagnostic", "/r/demo-maya"]) {
      const result = await visit(path);
      expect(result.headers.get("x-middleware-next")).toBe("1");
    }
  });

  it("preserves challenges and campaign parameters on old tool links", async () => {
    const link = await visit("/?challenge=demo-maya&ref=friend");
    expect(link.headers.get("location")).toBe("https://" + shared + "/true-grade-level?challenge=demo-maya&ref=friend");
    expect(freeCheckPath("demo-maya")).toBe("/diagnostic?challenge=demo-maya");
    expect(freeCheckPath(undefined, "home-check")).toBe("/diagnostic?from=outclass&ref=home-check");
  });

  it("keeps the free tool on the shared host when following a link from a dedicated domain", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://" + shared);
    const tool = await visit(trueGradeToolHref("footer-check"), branded);
    expect(tool.headers.get("location")).toBe("https://" + shared + "/true-grade-level?from=outclass&ref=footer-check");
    expect(trueGradeCheckHref("home-check")).toBe("https://" + shared + "/diagnostic?from=outclass&ref=home-check");
  });

  it("publishes one homepage and a separate tool in the shared sitemap even with a configured app prefix", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://" + shared);
    vi.stubEnv("NEXT_PUBLIC_OUTCLASS_URL", "https://" + shared + "/outclass");
    expect(marketingPath("/")).toBe("/");
    expect(marketingPath("/onboarding")).toBe("/outclass/onboarding");
    expect(outclassCanonicalUrl("/")).toBe("https://" + shared + "/");
    const urls = sitemap().map(page => page.url);
    expect(urls).toContain("https://" + shared + "/true-grade-level");
    expect(urls).toContain("https://" + shared + "/");
    expect(urls).not.toContain("https://" + shared + "/outclass");
    vi.stubEnv("NEXT_PUBLIC_OUTCLASS_URL", "https://" + branded);
    expect(sitemap().every(page => new URL(page.url).host === branded)).toBe(true);
  });
});
