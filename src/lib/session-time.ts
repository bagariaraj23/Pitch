/** Short-lived proof for API calls. The refresh token in the other cookie renews it. */
export const ACCESS_MAX_AGE = 15 * 60;

/** Stays in the database, hashed, and rotates on each renewal. */
export const REFRESH_MAX_AGE = 30 * 24 * 60 * 60;

/** Renew slightly early so a request does not fail on the exact expiry second. */
const SKEW_MS = 30_000;

export function accessTokenStale(token: string | undefined, now = Date.now()) {
  if (!token) return true;
  const part = token.split(".")[1];
  if (!part) return true;
  try {
    const padded = part.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof json.exp !== "number" || json.exp * 1000 <= now + SKEW_MS;
  } catch {
    return true;
  }
}
