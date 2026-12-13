import { describe, expect, it, vi } from "vitest";
import { attribution, linkDestination, measurementId, pageFields, pageFor, permittedParams, setReporter, track, type Params } from "./analytics";
import { marketingPages } from "./marketing-registry";

const host = "www.meetoutclass.com";
const origin = "https://" + host;

describe("Outclass GA4", () => {
  it("reserves the production stream for the production domains", () => {
    for (const domain of [host, "meetoutclass.com"]) expect(measurementId(domain)).toBe("G-QFQKV7HML7");
    for (const domain of ["localhost","meetoutclass.com.evil.test","true-grade-level.vercel.app","dev.meetoutclass.com"])
      expect(measurementId(domain)).toBeNull();
    expect(measurementId(host, "off")).toBeNull();
    expect(measurementId(host, "bad?id=secret")).toBeNull();
  });
  it.each(["/admin", "/admin/results", "/outclass/admin", "/outclass/auth/setup",
    "/outclass/guardian", "/outclass/onboarding/guardian/verify", "/api/sprint",
    "/outclass/login", "/outclass/metrics", "/other/anything"])("excludes %s", path => {
    expect(pageFor(path, host)).toBeNull();
  });
  it.each([
    ["/diagnostic", "free_check"], ["/outclass/diagnostic","assessment"], ["/outclass/learn/private","lesson"],
    ["/r/private","results"], ["/r/sprint_private","challenge"], ["/r/private/lesson","pilot_lesson"],
    ["/outclass/share/private","shared_map"], ["/outclass/review/private","review"],
    ["/outclass/blog/private","article"], ["/outclass/learn/check/private","practice"],
  ])("tracks only a fixed category for %s", (path, expected) => {
    const route = pageFor(path, host);
    expect(route).toBe(expected);
    expect(JSON.stringify(pageFields(route!))).not.toContain("private");
  });
  it("discards arbitrary URL and referrer data", () => {
    const url = new URL(origin + "/?utm_source=reddit&utm_medium=social&utm_campaign=sneaker_math&ref=secret#draft");
    expect(attribution(url, "https://www.reddit.com/r/private?foo")).toEqual({
      campaign_source: "reddit", campaign_medium: "social", campaign_name: "sneaker_math", page_referrer: "https://reddit.com/",
    });
    expect(attribution(new URL(origin + "/?utm_source=name@example.com&utm_medium=987654321&utm_campaign=RealName"), "https://private.example.org/path")).toEqual({page_referrer:""});
    expect(linkDestination(new URL(origin + "/outclass/onboarding?import=secret"),origin)).toBe("save_map");
    expect(linkDestination(new URL(origin + "/diagnostic?subject=math"),origin)).toBe("subject_recheck");
    expect(linkDestination(new URL("https://evil.test/?token"),origin)).toBeNull();
  });
  it("allows typed actions and bounded numbers only, even if callers pass extra input", () => {
    expect(permittedParams({
      subject: "math", check_mode: "quick", step_number: 6, page_count: 10, question_count: -3,
      method: "private", email: "name@example.org", user_id: "123", grade: "12", percent_scrolled: NaN,
      destination: "javascript:alert()", step: "Answer", prompt: "my tutor conversation", url: origin,
    } as unknown as Params)).toEqual({ subject: "math", check_mode: "quick", step_number: 6 });
    const fn = vi.fn();
    setReporter(fn);
    track("check_complete", { duration_seconds: 37 });
    expect(fn).toHaveBeenCalledWith("check_complete", {duration_seconds: 37});
    setReporter(null);
    track("check_complete");
    expect(fn).toHaveBeenCalledTimes(1);
  });
  it("omits the hidden iPhone listing from marketing and the sitemap", () => {
    expect(marketingPages.some(item => item.path === "/download")).toBe(false);
  });
});
