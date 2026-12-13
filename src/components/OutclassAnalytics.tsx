"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  activationCookie, approvedSection, attribution, linkDestination, measurementId, metricsCookie,
  pageFields, pageFor, pageGroup, setReporter, track, type Page, type Section,
} from "@/lib/outclass/analytics";
import styles from "./OutclassAnalytics.module.css";

const changed = "outclass:analytics";
function cookie(name: string) {
  try { return document.cookie.split("; ").find(pair => pair.startsWith(name + "="))?.slice(name.length + 1); }
  catch { return undefined; }
}

function preference() {
  if (!measurementId(location.hostname) || location.protocol !== "https:") return "disabled";
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return "blocked";
  const saved = cookie(metricsCookie);
  return saved === "yes" || saved === "no" ? saved : "ask";
}
function subscribe(update: () => void) {
  window.addEventListener(changed, update);
  window.addEventListener("storage", update);
  window.addEventListener("focus", update);
  window.addEventListener("pageshow", update);
  return () => {
    window.removeEventListener(changed, update);
    window.removeEventListener("storage", update);
    window.removeEventListener("focus", update);
    window.removeEventListener("pageshow", update);
  };
}
const initial = () => "disabled" as const;

function choose(value: "yes" | "no") {
  try {
    document.cookie = metricsCookie + "=" + value + "; Max-Age=7776000; Path=/; SameSite=Lax; Secure";
    if (value === "no") {
      setReporter(null);
      for (const name of ["_ga", "_ga_" + measurementId(location.hostname)?.slice(2), activationCookie]) {
        document.cookie = name + "=; Max-Age=0; Path=/; SameSite=Lax; Secure";
      }
    }
    window.dispatchEvent(new Event(changed));
    localStorage.setItem(changed, String(Date.now()));
  } catch { /* Blocked storage leaves analytics off. */ }
}

function Buttons() {
  return <div className={styles.actions}>
    <button type="button" onClick={() => choose("no")}>No thanks</button>
    <button type="button" onClick={() => choose("yes")}>Allow analytics</button>
  </div>;
}
export function AnalyticsPreferences() {
  const value = useSyncExternalStore(subscribe, preference, initial);
  if (value === "disabled") return null;
  if (value === "blocked") return <p>Analytics is off because your browser sends Global Privacy Control.</p>;
  return <div className={styles.preferences}>
    <p role="status">Optional analytics is {value === "yes" ? "on" : "off"} on this browser.</p>
    <Buttons />
  </div>;
}

function sectionFor(element: Element): Section {
  if (element.closest("footer")) return "footer";
  if (element.closest(".oc-flight,.tgl-hero")) return "hero";
  if (element.closest(".tgl-finish,.oc-final-start")) return "finish";
  if (element.closest(".sprint-skill-list")) return "map";
  return approvedSection(element.closest("section[id]")?.id ?? "") ??
    (element.closest("nav,header") ? "header" : "content");
}

function observePage(page: Page) {
  const click = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest("a");
    if (!link || link.hasAttribute("download")) return;
    const destination = linkDestination(new URL(link.href, location.origin), location.origin);
    if (destination) track("cta_click", { destination, section_name: sectionFor(link) });
  };
  const toggle = (event: Event) => {
    if (!(event.target instanceof HTMLDetailsElement) || !event.target.open) return;
    const section = sectionFor(event.target);
    if (section === "faq" || section === "map") {
      const position = Array.from(event.target.parentElement?.querySelectorAll("details") ?? []).indexOf(event.target) + 1;
      track(section === "faq" ? "faq_open" : "subject_expand", { step_number: position });
    }
  };
  const seen = new Set<Section>();
  const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const section = sectionFor(entry.target);
      if (section !== "content" && !seen.has(section)) {
        seen.add(section);
        track("section_view", { section_name: section });
      }
      observer?.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -15% 0px" }) : null;
  const marketing = pageGroup(page) === "marketing" || page === "grade_tool";
  if (marketing) document.querySelectorAll("main section,footer").forEach(node => observer?.observe(node));
  let milestone = 0;
  function scroll() {
    const length = document.documentElement.scrollHeight - innerHeight;
    if (length < 150) return;
    while (milestone < 100 && scrollY + 2 >= length * (milestone + 25) / 100) {
      milestone += 25;
      track("scroll_depth", { percent_scrolled: milestone });
    }
  }
  if (marketing) window.addEventListener("scroll", scroll, { passive: true });
  document.addEventListener("click", click, true);
  document.addEventListener("toggle", toggle, true);
  return () => {
    observer?.disconnect();
    window.removeEventListener("scroll", scroll);
    document.removeEventListener("click", click, true);
    document.removeEventListener("toggle", toggle, true);
  };
}

type TagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

export function startTag(frame: HTMLIFrameElement, id: string, app: boolean) {
  const pending: unknown[][] = [];
  const landing = new URL(location.href);
  const acquisition = attribution(landing, document.referrer);
  let previous = acquisition.page_referrer;
  let referrer = previous;
  let ready = false;
  const send = (...args: unknown[]) => {
    if (ready) (frame.contentWindow as TagWindow | null)?.gtag?.(...args);
    else if (pending.length < 50) pending.push(args);
  };
  const load = () => {
    const doc = frame.contentDocument;
    const target = frame.contentWindow as TagWindow | null;
    const first = pageFor(landing.pathname, landing.host);
    if (!target || !first || !doc?.documentElement.hasAttribute("data-measure") || preference() !== "yes") return;
    target.dataLayer = [];
    target.gtag = function () {
      // Google's command queue must receive arguments objects.
      // eslint-disable-next-line prefer-rest-params
      target.dataLayer?.push(arguments);
    };
    const tag = target.gtag;
    tag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    tag("js", new Date());
    tag("config", id, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: "none", cookie_expires: 7776000, cookie_update: false, cookie_flags: "SameSite=Lax;Secure",
      ...pageFields(first), ...acquisition,
    });
    ready = true;
    for (const args of pending.splice(0)) tag(...args);
    if (app && cookie(activationCookie) === "1") {
      document.cookie = activationCookie + "=; Max-Age=0; Path=/; Secure; SameSite=Lax";
      track("sign_up");
    }
    const script = doc.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    doc.head.append(script);
  };
  frame.addEventListener("load", load, { once: true });
  setReporter((event, params) => {
    const page = pageFor(location.pathname, location.host);
    if (!page || preference() !== "yes" || (pageGroup(page) === "app") !== app) return;
    const fields = pageFields(page);
    if (event === "page_view") {
      referrer = previous;
      previous = fields.page_location;
    }
    send("event", event, { ...fields, page_referrer: referrer, ...params, send_to: id });
  });
  frame.src = "/outclass/metrics" + (app ? "?app=1" : "");
  document.body.append(frame);
  return () => {
    frame.removeEventListener("load", load);
    setReporter(null);
    frame.remove();
  };
}

function Measurement({ page, id }: { page: Page; id: string }) {
  const app = pageGroup(page) === "app";
  useEffect(() => {
    // Isolate history, automatic titles, links, and form detection from the actual site.
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = "Optional analytics";
    frame.referrerPolicy = "no-referrer";
    return startTag(frame, id, app);
  }, [app, id]);
  useEffect(() => {
    track("page_view");
    return observePage(page);
  }, [page]);
  return null;
}

export function OutclassAnalytics({ path, host }: { path: string; host: string }) {
  const value = useSyncExternalStore(subscribe, preference, initial);
  const [suspended, suspend] = useState(false);
  useEffect(() => {
    const stop = () => suspend(true);
    const sync = (event: StorageEvent) => { if (event.key === "outclass.family.switched") stop(); };
    window.addEventListener("storage", sync);
    window.addEventListener("outclass:private-session", stop);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("outclass:private-session", stop);
    };
  }, []);
  const id = measurementId(host);
  const page = pageFor(path, host);
  if (!id || !page || suspended) return null;
  if (value === "yes") return <Measurement page={page} id={id} />;
  if (value !== "ask" || !(pageGroup(page) === "marketing" || page === "grade_tool" || page === "free_check")) return null;
  return <aside className={styles.prompt} aria-label="Optional analytics">
    <strong>Help improve Outclass</strong>
    <p>If you’re 18 or older, you can allow Google Analytics cookies to measure feature use. We exclude answers and chat content. <a href="/outclass/privacy#analytics">Privacy choices</a></p>
    <Buttons />
  </aside>;
}
