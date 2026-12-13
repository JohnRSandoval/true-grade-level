import { NextResponse, type NextRequest } from "next/server";
import { createOutclassAuthClient } from "@/lib/outclass/auth-client";
import { trueGradeLevelPath, trueGradeLevelUrl } from "@/lib/outclass/marketing";
import {
  isOutclassHost,
  isOutclassAdminPath,
  isOutclassApiPath,
  isOutclassLegalPath,
  isOutclassMarketingPath,
  isOutclassPath,
  isProtectedOutclassPath,
  outclassLoginPath,
  outclassPath,
  outclassRequestHostHeader,
  stripOutclassPrefix,
} from "@/lib/outclass/routing";

export async function middleware(request: NextRequest) {
  const host = request.headers.get("host");
  const brandedHost = isOutclassHost(host);
  const pathname = request.nextUrl.pathname;
  const prefixed = isOutclassPath(pathname);
  const api = isOutclassApiPath(pathname);
  const navigation = request.method === "GET" || request.method === "HEAD";
  const challenge = navigation && pathname === "/" && request.nextUrl.searchParams.has("challenge");
  if (brandedHost && navigation && (pathname === trueGradeLevelPath || challenge)) {
    const destination = trueGradeLevelUrl();
    destination.search = request.nextUrl.search;
    return NextResponse.redirect(destination);
  }
  const path = stripOutclassPrefix(pathname);
  const brandedAlias = brandedHost && prefixed &&
    (isOutclassMarketingPath(path) || isOutclassLegalPath(path) || ["/onboarding", "/login"].includes(path));
  if (navigation && (challenge || pathname === "/outclass" || brandedAlias)) {
    const canonical = request.nextUrl.clone();
    canonical.pathname = challenge ? trueGradeLevelPath : path;
    if (host && /^[a-z0-9.-]+(?::\d{1,5})?$/i.test(host)) canonical.host = host;
    return NextResponse.redirect(canonical, 308);
  }
  if (pathname === "/" || pathname === "/sitemap.xml" || pathname === "/robots.txt") return NextResponse.next();
  if (!brandedHost && !prefixed && !api) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = outclassPath(path, false);
  const continueRequest = () => {
    const headers = new Headers(request.headers);
    headers.set(outclassRequestHostHeader, host ?? "");
    const options = { request: { headers } };
    return brandedHost && !prefixed && !api ? NextResponse.rewrite(url, options) : NextResponse.next(options);
  };

  const adminPath = isOutclassAdminPath(path);
  if (!adminPath && !isProtectedOutclassPath(path)) return continueRequest();

  let response = continueRequest();
  const cacheHeaders = new Headers({ "Cache-Control": "private, no-store" });
  if (adminPath) cacheHeaders.set("X-Robots-Tag", "noindex, nofollow");
  const supabase = createOutclassAuthClient(brandedHost, {
    getAll: () => request.cookies.getAll(),
    setAll(values, headers) {
      values.forEach(({ name, value }) => request.cookies.set(name, value));
      const nextResponse = continueRequest();
      response.cookies.getAll().forEach((cookie) => nextResponse.cookies.set(cookie));
      values.forEach(({ name, value, options }) => nextResponse.cookies.set(name, value, options));
      Object.entries(headers).forEach(([name, value]) => cacheHeaders.set(name, value));
      response = nextResponse;
    },
  });

  const auth = await supabase?.auth.getClaims();
  if (!adminPath && (auth?.error || !auth?.data?.claims.sub)) {
    const destination = outclassLoginPath(brandedHost, path + request.nextUrl.search);
    const location = new URL(destination, request.url);
    if (host && /^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::\d{1,5})?$/i.test(host)) {
      // Self-hosted Next may put its bind address in request.url.
      location.port = "";
      location.host = host;
    }
    const redirect = NextResponse.redirect(location);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    response = redirect;
  }

  cacheHeaders.forEach((value, key) => response.headers.set(key, value));
  return response;
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico$).*)"],
};
