import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { allowedCorsOrigin, securityHeaders } from "@/lib/http-policy";
import { accessTokenStale } from "@/lib/session-time";

export function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? request.nextUrl.host;
  const isApi = request.nextUrl.pathname.startsWith("/api");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-uphaar-path", request.nextUrl.pathname);
  const response =
    isApi && request.method === "OPTIONS"
      ? new NextResponse(null, { status: 204 })
      : NextResponse.next({ request: { headers: requestHeaders } });

  for (const [key, value] of Object.entries(securityHeaders(host))) {
    response.headers.set(key, value);
  }

  const dest = request.headers.get("sec-fetch-dest");
  const refresh = request.cookies.get("uphaar_refresh")?.value;
  const access = request.cookies.get("uphaar_access")?.value;
  if (!isApi && request.method === "GET" && refresh && accessTokenStale(access) && (dest === "document" || !dest)) {
    const url = request.nextUrl.clone();
    url.pathname = "/api/auth/refresh";
    url.search = `?next=${encodeURIComponent(`${request.nextUrl.pathname}${request.nextUrl.search}`)}`;
    return NextResponse.redirect(url);
  }

  if (isApi) {
    const allow = allowedCorsOrigin(request.headers.get("origin"), [request.headers.get("host"), request.nextUrl.host]);
    if (allow) {
      response.headers.set("access-control-allow-origin", allow);
      response.headers.set("access-control-allow-methods", "GET,POST,PATCH,DELETE,OPTIONS");
      response.headers.set("access-control-allow-headers", "content-type, authorization");
      response.headers.set("vary", "origin");
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
