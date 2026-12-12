import { afterEach, describe, expect, it, vi } from "vitest";
import { outclassCanonicalUrl, outclassImageUrl } from "./marketing";
import { mapPublicHref } from "./public-map";
import { isOutclassHost, isProtectedOutclassPath, outclassAuthFlowUrl, outclassPath, safeOutclassDestination } from "./routing";

afterEach(() => vi.unstubAllEnvs());

describe("Outclass host routing", () => {
  it("recognizes Outclass subdomains and the configured hostname", () => {
    vi.stubEnv("NEXT_PUBLIC_OUTCLASS_HOST", "learning.example.org");
    expect(isOutclassHost("OuTcLaSs.example.org:3000")).toBe(true);
    expect(isOutclassHost("learning.example.org.:3000")).toBe(true);
    expect(isOutclassHost("outclass-example.org")).toBe(false);
    expect(isOutclassHost("example.org, outclass.example.org")).toBe(false);
    expect(outclassPath("/onboarding", true)).toBe("/onboarding");
    expect(outclassPath("/onboarding", false)).toBe("/outclass/onboarding");
  });

  it("preserves True Grade Level even if it appears in the Outclass host setting", () => {
    vi.stubEnv("NEXT_PUBLIC_OUTCLASS_HOST", "true-grade-level.vercel.app");
    expect(isOutclassHost("true-grade-level.vercel.app")).toBe(false);
  });

  it("uses the configured branded domain for website, social and public map URLs", () => {
    vi.stubEnv("NEXT_PUBLIC_OUTCLASS_URL", "https://learning.example.org/");
    expect(isOutclassHost("learning.example.org")).toBe(true);
    expect(outclassCanonicalUrl("/privacy")).toBe("https://learning.example.org/privacy");
    expect(outclassImageUrl("/terms")).toBe("https://learning.example.org/api/outclass/marketing-og?path=%2Fterms");
    expect(mapPublicHref("sample", false)).toBe("https://learning.example.org/share/sample");
  });

  it("keeps the /outclass mount when the configured domain uses the shared site layout", () => {
    vi.stubEnv("NEXT_PUBLIC_OUTCLASS_URL", "https://outclass.example.org/outclass/");
    expect(isOutclassHost("outclass.example.org")).toBe(false);
    expect(outclassCanonicalUrl("/terms")).toBe("https://outclass.example.org/outclass/terms");
    expect(outclassAuthFlowUrl("/auth/callback", "https://outclass.example.org", false).href)
      .toBe("https://outclass.example.org/outclass/auth/callback");
  });

  it("ignores invalid configured bases rather than exposing credentials or unroutable paths", () => {
    vi.stubEnv("NEXT_PUBLIC_OUTCLASS_URL", "https://user:password@learning.example.org/");
    expect(isOutclassHost("learning.example.org")).toBe(false);
    expect(outclassCanonicalUrl("/privacy")).toBe("https://true-grade-level.vercel.app/outclass/privacy");
    vi.stubEnv("NEXT_PUBLIC_OUTCLASS_URL", "https://learning.example.org/unroutable");
    expect(isOutclassHost("learning.example.org")).toBe(false);
  });
});

describe("Outclass sign-in destinations", () => {
  it("returns to the originating host for the PKCE exchange", () => {
    vi.stubEnv("NEXT_PUBLIC_OUTCLASS_URL", "https://learning.example.org");
    expect(outclassAuthFlowUrl("/auth/callback", "https://learning.example.org", true).href)
      .toBe("https://learning.example.org/auth/callback");
    expect(outclassAuthFlowUrl("/auth/callback", "https://true-grade-level.vercel.app", false).href)
      .toBe("https://true-grade-level.vercel.app/outclass/auth/callback");
    expect(outclassAuthFlowUrl("/auth/email-link", "http://localhost:3000", false).href)
      .toBe("http://localhost:3000/outclass/auth/email-link");
  });

  it("retains safe nested paths and queries", () => {
    expect(safeOutclassDestination("/outclass/learn/science?review=1")).toBe("/learn/science?review=1");
    expect(safeOutclassDestination("/outclass/onboarding?role=guardian")).toBe("/onboarding?role=guardian");
    expect(safeOutclassDestination("/outclass/guardian")).toBe("/guardian");
    expect(isProtectedOutclassPath("/diagnostic/session")).toBe(true);
    expect(isProtectedOutclassPath("/guardian/history")).toBe(true);
    for (const path of ["/labs", "/path", "/work-review"]) {
      expect(isProtectedOutclassPath(path)).toBe(true);
      expect(safeOutclassDestination(path + "?goal=math")).toBe(path + "?goal=math");
      expect(isProtectedOutclassPath(path + "way")).toBe(false);
    }
    expect(isProtectedOutclassPath("/diagnostics")).toBe(false);
  });

  it("defaults to the dashboard when a return path leaves Outclass", () => {
    for (const target of [
      "https://example.com", "//example.com", "/\\example.com", "/outclass/../admin",
      "/learn/%2e%2e/r/demo-maya", "/login",
    ]) {
      expect(safeOutclassDestination(target)).toBe("/dashboard");
    }
  });
});
