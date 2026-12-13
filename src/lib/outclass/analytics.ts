import { isOutclassHost, isOutclassPath, stripOutclassPrefix } from "./routing";

// This is a public stream identifier. Never send preview or pilot traffic to it.
export const metricsCookie = "oc_analytics";
export const activationCookie = "oc_new_profile";
export function measurementId(hostname: string, configured = process.env.NEXT_PUBLIC_OUTCLASS_GA_ID) {
  const id = configured || "G-QFQKV7HML7";
  return /^(www\.)?meetoutclass\.com$/.test(hostname) && /^G-[A-Z0-9]{6,20}$/.test(id)
    && process.env.NEXT_PUBLIC_VERCEL_ENV !== "preview" ? id : null;
}

const pages = {
  home: "/", grade_tool: "/true-grade-level", free_check: "/diagnostic", results: "/r/map",
  challenge: "/r/shared", sample_map: "/r/demo", pilot_lesson: "/r/map/lesson", reveal: "/r/map/reveal",
  homeschool: "/for-homeschool", gifted: "/for-gifted", self_taught: "/for-self-taught",
  coding: "/tools/math-for-coding", esa: "/tools/esa-guide", blog: "/blog", article: "/blog/article",
  onboarding: "/onboarding", dashboard: "/dashboard", assessment: "/assessment",
  lesson: "/learn/lesson", practice: "/learn/check", comeback: "/learn/comeback",
  review: "/review", labs: "/labs", path: "/path", work_review: "/work-review", shared_map: "/share/map",
} as const;
export type Page = keyof typeof pages;
const routes = new Map<string, Page>((Object.keys(pages) as Page[]).map(key => [pages[key], key]));
const appPages = new Set<Page>(["dashboard", "assessment", "lesson", "practice", "comeback", "review", "labs", "path", "work_review"]);
export function pageGroup(page: Page) {
  if (appPages.has(page)) return "app";
  if (["free_check", "grade_tool", "results", "challenge", "sample_map", "pilot_lesson", "reveal"].includes(page)) return "grade_check";
  return page === "onboarding" ? "onboarding" : "marketing";
}

// Unknown paths, admin, guardians, login, email links, recovery and private settings fail closed.
export function pageFor(path: string, host: string): Page | null {
  const route = stripOutclassPrefix(path);
  if (route === "/diagnostic") return isOutclassPath(path) || isOutclassHost(host) ? "assessment" : "free_check";
  if (/^\/blog\/[a-z0-9-]+$/.test(route)) return "article";
  if (/^\/share\/[^/]+$/.test(route)) return "shared_map";
  if (/^\/r\/[^/]+\/lesson$/.test(route)) return "pilot_lesson";
  if (/^\/r\/[^/]+\/reveal$/.test(route)) return "reveal";
  if (/^\/r\/[^/]+$/.test(route)) return /^\/r\/demo-/.test(route) ? "sample_map"
    : /^\/r\/(share_|sprint_)/.test(route) ? "challenge" : "results";
  if (/^\/learn\/check\/[^/]+$/.test(route)) return "practice";
  if (/^\/learn\/[^/]+$/.test(route) && route !== "/learn/comeback") return "lesson";
  if (/^\/review\/[^/]+$/.test(route)) return "review";
  return routes.get(route) ?? null;
}

const sources = ["reddit","instagram","facebook","tiktok","linkedin","youtube","google","bing","x","twitter","newsletter","outclass"];
const media = ["social","paid_social","organic","email","referral","video","cpc","display","organic_social","paid","post"];
const campaigns = ["true_grade_level","sneaker_math","outclass", ...(process.env.NEXT_PUBLIC_OUTCLASS_CAMPAIGNS ?? "").split(",")];
function approved(value: string | null, options: readonly string[]) {
  const slug = value?.toLowerCase();
  return slug && /^[a-z0-9_-]{1,48}$/.test(slug) && options.includes(slug) ? slug : undefined;
}

export function attribution(url: URL, referrer: string) {
  const source = approved(url.searchParams.get("utm_source"), sources);
  const medium = approved(url.searchParams.get("utm_medium"), media);
  const name = approved(url.searchParams.get("utm_campaign"), campaigns);
  let referringSite = "";
  try {
    const from = new URL(referrer);
    const site = sources.find(key => from.hostname === key + ".com" || from.hostname.endsWith("." + key + ".com"));
    if (site) referringSite = "https://" + site + ".com/";
  } catch { /* No referring site. */ }
  return {
    page_referrer: referringSite,
    ...(source && { campaign_source: source }),
    ...(medium && { campaign_medium: medium }),
    ...(name && { campaign_name: name }),
  };
}

export function pageFields(page: Page) {
  return {
    page_location: "https://www.meetoutclass.com" + pages[page],
    page_title: page.replaceAll("_", " "), content_group: pageGroup(page),
  };
}

export const sections = ["hero","header","footer","how-it-works","photo-lesson","free-tools","try-a-lesson",
  "faq","mastery","example-map","finish","map","content"] as const;
export type Section = (typeof sections)[number];

type EventName = "page_view" | "cta_click" | "section_view" | "scroll_depth" | "faq_open" | "demo_interaction"
  | "photo_added" | "photo_removed" | "photo_handoff" | "photo_error" | "tool_interaction"
  | "check_mode_select" | "check_start" | "check_resume" | "check_back" | "check_answer" | "check_skip"
  | "check_core_complete" | "check_complete" | "check_error" | "check_pause" | "map_download" | "share"
  | "subject_expand" | "onboarding_step" | "sign_up" | "dashboard_tab" | "lesson_start"
  | "lesson_step" | "lesson_hint" | "lesson_complete" | "lesson_error" | "lab_check"
  | "otto_open" | "otto_message" | "otto_reply" | "otto_error" | "otto_plan_saved" | "otto_dictation"
  | "photo_lesson_created" | "work_review_complete";

const labels = {
  section_name: sections,
  destination: [...Object.keys(pages), ...sections, "login", "save_map", "subject_recheck", "compare", "resource"],
  check_mode: ["quick", "detailed", "focused", "full", "single"],
  subject: ["math", "arts", "engineering", "science", "writing", "reading", "all"],
  method: ["copy_link","manual_link","forward","back","filter","try","web","games","ai","prepare","save",
    "learn","badges","map","profile","inline","standalone","text","photos","voice","complete","early"],
} as const;

// Runtime allowlist as well as typed call sites. Never spread event objects, user text, IDs,
// errors, filenames, grades, scores, or the current URL into an analytics payload.
type Measures = { step_number?: number; page_count?: number; percent_scrolled?: number; question_count?: number; duration_seconds?: number };
export type Params = Measures & { [K in keyof typeof labels]?: (typeof labels)[K][number] };
const bounds: Record<keyof Measures, number> = {
  step_number: 500, page_count: 5, percent_scrolled: 100, question_count: 500, duration_seconds: 86400,
};

export function permittedParams(input: Params) {
  const result: Record<string, string | number> = {};
  for (const key of Object.keys(labels) as (keyof typeof labels)[]) {
    const value = input[key];
    if (typeof value === "string" && (labels[key] as readonly string[]).includes(value)) result[key] = value;
  }
  for (const key of Object.keys(bounds) as (keyof Measures)[]) {
    const value = input[key];
    if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= bounds[key]) result[key] = value;
  }
  return result;
}

type Reporter = (name: EventName, fields: Record<string, string | number>) => void;
let reporter: Reporter | null = null;
export function setReporter(next: Reporter | null) {
  reporter = next;
}

export function track(name: EventName, fields: Params = {}) {
  try { reporter?.(name, permittedParams(fields)); } catch { /* Analytics must never block a learner action. */ }
}

export function linkDestination(url: URL, origin: string) {
  if (url.origin !== origin && !measurementId(url.hostname)) return null;
  const route = stripOutclassPrefix(url.pathname);
  const anchor = approvedSection(url.hash.slice(1));
  if (anchor) return anchor;
  if (route === "/login") return "login";
  if (route === "/onboarding" && url.searchParams.has("import")) return "save_map";
  if (route === "/diagnostic" && url.searchParams.has("subject")) return "subject_recheck";
  if (route === "/diagnostic" && url.searchParams.has("challenge")) return "compare";
  return pageFor(url.pathname, url.host);
}
export function approvedSection(id: string) {
  return sections.find(section => section === id);
}
