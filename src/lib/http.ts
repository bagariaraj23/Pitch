import { NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, toPublicUser, type PublicUser } from "@/lib/auth";
import { clientErrorText } from "@/lib/client-error";
import { AppError } from "@/lib/errors";
import { assertBrowserOrigin } from "@/lib/security";
import { ACCESS_MAX_AGE, REFRESH_MAX_AGE } from "@/lib/session-time";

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

export function blockedOrigin(request: Request) {
  try {
    assertBrowserOrigin(request);
    return null;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Cross-site request blocked.";
    const status = err instanceof AppError ? err.statusCode : 403;
    return error(message, status);
  }
}

export function fromError(err: unknown) {
  if (err instanceof AppError) return error(err.message, err.statusCode);
  if (err instanceof Error && err.message === "Sign-in is not configured.") {
    return error("Sign-in is not configured.", 503);
  }
  console.error(clientErrorText(err));
  if (process.env.NODE_ENV === "production") return error("Something went wrong.", 500);
  return error(clientErrorText(err), 500);
}

export function withSession(body: unknown, accessToken: string, refreshToken: string, status = 200) {
  const response = json(body, status);
  const access = cookie(ACCESS_COOKIE, accessToken, ACCESS_MAX_AGE);
  const refresh = cookie(REFRESH_COOKIE, refreshToken, REFRESH_MAX_AGE);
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
