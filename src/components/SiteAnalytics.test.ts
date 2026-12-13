import { describe, expect, it } from "vitest";
import { redactAnalyticsEvent } from "./SiteAnalytics";

describe("analytics page views", () => {
  const origin = "https://true-grade-level.vercel.app";

  it.each([
    ["/true-grade-level?challenge=private-token", "/true-grade-level"],
    ["/diagnostic?attempt=private-id#step", "/diagnostic"],
    ["/r/12345678-1234-4000-8000-123456789012/reveal", "/r/[slug]/reveal"],
    ["/r/share_private-token?vs=demo-dev", "/r/[slug]"],
    ["/r/owner-token/lesson", "/r/[slug]/lesson"],
    ["/r/demo-maya?vs=demo-dev", "/r/demo-maya"],
  ])("reports %s as %s", (path, expectedPath) => {
    const event = redactAnalyticsEvent({ type: "pageview", url: origin + path });
    expect(event?.url).toBe(origin + expectedPath);
  });

  it("skips admin page views", () => {
    expect(redactAnalyticsEvent({ type: "pageview", url: origin + "/admin/results?result=private-id" })).toBeNull();
  });

  it.each([origin + "/?ref=home", origin + "/outclass", origin + "/outclass/login", "https://outclass.example.com/"])(
    "excludes Outclass from the pilot analytics at %s",
    (url) => expect(redactAnalyticsEvent({ type: "pageview", url })).toBeNull(),
  );

  it.each(["meetoutclass.com", "www.meetoutclass.com"])("keeps %s out of pilot analytics", host => {
    expect(redactAnalyticsEvent({ type: "pageview", url: "https://" + host + "/r/abc?vs=123" })).toBeNull();
  });
});
