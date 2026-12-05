import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  const origin = request.headers.get("origin") ?? "*";
  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: cors(origin),
    });
  }

  const response = NextResponse.next();
  for (const [key, value] of Object.entries(cors(origin))) {
    response.headers.set(key, value);
  }
  return response;
}

function cors(origin: string) {
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type, authorization",
    vary: "origin",
  };
}

export const config = {
  matcher: "/api/:path*",
};
