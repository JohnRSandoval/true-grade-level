const prefix = "/outclass";
const trueGradeProductionHost = "true-grade-level.vercel.app";
export const trueGradeProductionOrigin = "https://" + trueGradeProductionHost;
export const outclassRequestHostHeader = "x-outclass-request-host";

function hostname(host: string | null | undefined): string {
  return (host ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
}

function configuredOutclassBase() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_OUTCLASS_URL ?? "");
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.search || url.hash
      || !["/", prefix, prefix + "/"].includes(url.pathname)
      || (hostname(url.host) === trueGradeProductionHost && url.pathname === "/")) return null;
    return url;
  } catch {
    return null;
  }
}

export function isOutclassHost(host: string | null | undefined): boolean {
  const name = hostname(host);
  if (!name || name === trueGradeProductionHost) return false;
  const configured = configuredOutclassBase();
  if (configured && hostname(configured.host) === name) return configured.pathname === "/";
  return name === hostname(process.env.NEXT_PUBLIC_OUTCLASS_HOST)
    || /^outclass\.[a-z0-9-]+(?:\.[a-z0-9-]+)*$/.test(name);
}

export function stripOutclassPrefix(pathname: string): string {
  if (pathname === prefix) return "/";
  return pathname.startsWith(prefix + "/") ? pathname.slice(prefix.length) : pathname;
}

export function isOutclassPath(pathname: string): boolean {
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

export function isOutclassApiPath(pathname: string): boolean {
  return pathname === "/api/outclass" || pathname.startsWith("/api/outclass/");
}

export function isOutclassAdminPath(path: string): boolean {
  return ["/admin", "/api/admin", "/api/outclass/admin"].some(
    root => path === root || path.startsWith(root + "/"),
  );
}

export function isOutclassMarketingPath(pathname: string): boolean {
  return pathname === "/" || pathname === "/download" || /^\/(?:for-(?:homeschool|gifted|self-taught)|tools\/(?:math-for-coding|esa-guide)|blog(?:\/[a-z0-9-]+)?)$/.test(pathname);
}

export function isOutclassLegalPath(pathname: string): boolean {
  return pathname === "/privacy" || pathname === "/terms";
}

export function outclassPath(path: string, brandedHost: boolean): string {
  return brandedHost ? path : path === "/" ? prefix : prefix + path;
}

export function configuredOutclassUrl(path: string) {
  const base = configuredOutclassBase();
  return base ? new URL(outclassPath(path, base.pathname === "/"), base.origin) : null;
}

export function outclassAuthFlowUrl(path: string, origin: string, brandedHost: boolean) {
  const configured = configuredOutclassUrl(path);
  // The callback must use the origin that issued the PKCE and return cookies.
  return configured?.origin === origin ? configured : new URL(outclassPath(path, brandedHost), origin);
}

export function isProtectedOutclassPath(pathname: string): boolean {
  return ["/dashboard", "/diagnostic", "/guardian", "/learn", "/review", "/work-review", "/labs", "/path"].some(
    (root) => pathname === root || pathname.startsWith(root + "/"),
  );
}

export function safeOutclassDestination(value: unknown): string {
  if (typeof value !== "string" || value.length > 1024 || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/dashboard";
  }

  const url = new URL(value, "https://outclass.invalid");
  const pathname = stripOutclassPrefix(url.pathname);
  return pathname === "/onboarding" || isProtectedOutclassPath(pathname) ? pathname + url.search : "/dashboard";
}

export function outclassLoginPath(brandedHost: boolean, next: string): string {
  return outclassPath("/login", brandedHost) + "?" + new URLSearchParams({ next });
}
