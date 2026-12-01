"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

export function redactAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return null;

  url.search = "";
  url.hash = "";

  const result = /^\/r\/([^/]+)(.*)$/.exec(url.pathname);
  if (result && result[1] !== "demo-maya" && result[1] !== "demo-dev") {
    url.pathname = `/r/[slug]${result[2]}`;
  }

  return { ...event, url: url.href };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={redactAnalyticsEvent} />;
}
