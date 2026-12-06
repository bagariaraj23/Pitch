import { OAuth2Client } from "google-auth-library";
import { z } from "zod";

const ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);
const SUBJECT = /^[A-Za-z0-9_-]{1,255}$/;
const VERIFY_TIMEOUT_MS = 5000;

export class GoogleNotConfiguredError extends Error {
  constructor() {
    super("Google sign-in is not configured.");
    this.name = "GoogleNotConfiguredError";
  }
}

export class GoogleVerifyTimeoutError extends Error {
  constructor() {
    super("Google took too long to answer.");
    this.name = "GoogleVerifyTimeoutError";
  }
}

export type GoogleIdentity = {
  email: string;
  sub: string;
  name: string;
};

type ClaimInput = {
  email?: unknown;
  email_verified?: unknown;
  sub?: unknown;
  name?: unknown;
  aud?: unknown;
  iss?: unknown;
};

/** Client ids this app will accept as the token audience. The first is the web client. */
export function googleClientIds() {
  const primary = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const extra = (process.env.GOOGLE_ADDITIONAL_CLIENT_IDS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return [...new Set([primary, ...extra].filter(Boolean))];
}

/**
 * Accept a Google ID-token payload only when Google says the email is verified,
 * the issuer is Google, and the audience is one of this app's client ids.
 * The signature and expiry are checked before this runs.
 */
export function acceptedGoogleClaims(payload: ClaimInput, audiences: string[]): GoogleIdentity | null {
  if (audiences.length === 0) return null;
  if (typeof payload.iss !== "string" || !ISSUERS.has(payload.iss)) return null;
  if (payload.email_verified !== true) return null;
  if (typeof payload.email !== "string") return null;
  const email = payload.email.trim().toLowerCase();
  if (email.length > 180 || !z.string().email().safeParse(email).success) return null;
  if (typeof payload.sub !== "string" || !SUBJECT.test(payload.sub)) return null;
  const presented = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audiences.some((id) => presented.includes(id))) return null;
  return {
    email,
    sub: payload.sub,
    name: typeof payload.name === "string" ? payload.name : "",
  };
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdentity | null> {
  if (idToken.length < 20 || idToken.length > 4096) return null;
  const audiences = googleClientIds();
  if (audiences.length === 0) throw new GoogleNotConfiguredError();

  const client = new OAuth2Client(audiences[0]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const ticket = await Promise.race([
      client.verifyIdToken({ idToken, audience: audiences }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new GoogleVerifyTimeoutError()), VERIFY_TIMEOUT_MS);
      }),
    ]);
    const payload = ticket.getPayload();
    if (!payload) return null;
    return acceptedGoogleClaims(payload, audiences);
  } catch (error) {
    if (error instanceof GoogleVerifyTimeoutError) throw error;
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
