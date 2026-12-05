import { NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, toPublicUser, type PublicUser } from "@/lib/auth";

const secure = process.env.NODE_ENV === "production";

function cookie(name: string, value: string, maxAge: number) {
  return {
    name,
    value,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure,
      path: "/",
      maxAge,
    },
  };
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "cache-control": "no-store",
    },
  });
}

export function error(message: string, status = 400) {
  return json({ error: message }, status);
}

export function withSession(body: unknown, accessToken: string, refreshToken: string) {
  const response = json(body);
  const access = cookie(ACCESS_COOKIE, accessToken, 60 * 60 * 24);
  const refresh = cookie(REFRESH_COOKIE, refreshToken, 60 * 60 * 24 * 30);
  response.cookies.set(access.name, access.value, access.options);
  response.cookies.set(refresh.name, refresh.value, refresh.options);
  return response;
}

export function clearSession() {
  const response = json({ ok: true });
  response.cookies.set(ACCESS_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}

export function userPayload(user: PublicUser, accessToken: string, refreshToken: string) {
  return {
    user: toPublicUser(user),
    accessToken,
    refreshToken,
  };
}
