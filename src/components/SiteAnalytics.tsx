"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { OutclassAnalytics } from "./OutclassAnalytics";
import { isOutclassHost, isOutclassPath } from "@/lib/outclass/routing";

export function redactAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (/^(www\.)?meetoutclass\.com$/.test(url.hostname) || url.pathname === "/" || isOutclassHost(url.host) || isOutclassPath(url.pathname)) return null;
  if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return null;

  url.search = "";
  url.hash = "";

  const result = /^\/r\/([^/]+)(.*)$/.exec(url.pathname);
  if (result && result[1] !== "demo-maya" && result[1] !== "demo-dev") {
    url.pathname = `/r/[slug]${result[2]}`;
  }

  return { ...event, url: url.href };
}

const subscribeToHost = () => () => {};
const getBrowserHost = () => window.location.host;
const getServerHost = () => null;

export function SiteAnalytics() {
  const path = usePathname();
  const host = useSyncExternalStore(subscribeToHost, getBrowserHost, getServerHost);
  if (!host) return null;
  if (/^(www\.)?meetoutclass\.com$/.test(host)) return <OutclassAnalytics host={host} path={path} />;
  if (path === "/" || isOutclassHost(host) || isOutclassPath(path)) return null;

  return <Analytics beforeSend={redactAnalyticsEvent} />;
}
