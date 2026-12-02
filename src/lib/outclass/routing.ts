const prefix = "/outclass";
export const outclassRequestHostHeader = "x-outclass-request-host";

function hostname(host: string | null | undefined): string {
  return (host ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
}

function configuredOutclassHost() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_OUTCLASS_URL ?? "");
    return url.pathname === "/" && ["https:", "http:"].includes(url.protocol) ? hostname(url.host) : "";
  } catch {
    return "";
  }
}

export function isOutclassHost(host: string | null | undefined): boolean {
  const name = hostname(host);
  if (!name || name === "true-grade-level.vercel.app") return false;
  return name === hostname(process.env.NEXT_PUBLIC_OUTCLASS_HOST)
    || name === configuredOutclassHost()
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

export function isOutclassMarketingPath(pathname: string): boolean {
  return pathname === "/" || /^\/(?:for-(?:homeschool|gifted|self-taught)|tools\/(?:math-for-coding|esa-guide)|blog(?:\/[a-z0-9-]+)?)$/.test(pathname);
}

export function isOutclassLegalPath(pathname: string): boolean {
  return pathname === "/privacy" || pathname === "/terms";
}

export function outclassPath(path: string, brandedHost: boolean): string {
  return brandedHost ? path : path === "/" ? prefix : prefix + path;
}

export function isProtectedOutclassPath(pathname: string): boolean {
  return ["/dashboard", "/diagnostic", "/learn", "/review"].some(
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
