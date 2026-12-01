import { afterEach, describe, expect, it, vi } from "vitest";
import { isOutclassHost, isProtectedOutclassPath, outclassPath, safeOutclassDestination } from "./routing";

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
});

describe("Outclass sign-in destinations", () => {
  it("retains safe nested paths and queries", () => {
    expect(safeOutclassDestination("/outclass/learn/science?review=1")).toBe("/learn/science?review=1");
    expect(isProtectedOutclassPath("/diagnostic/session")).toBe(true);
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
