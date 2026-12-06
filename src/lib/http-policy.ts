export function securityHeaders(host: string | null) {
  const headers: Record<string, string> = {
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "strict-origin-when-cross-origin",
    "permissions-policy": "camera=(), microphone=(), geolocation=()",
    "content-security-policy":
      "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self' https://api.razorpay.com",
  };
  const name = host?.split(":")[0] ?? "";
  if (name && name !== "localhost" && name !== "127.0.0.1") {
    headers["strict-transport-security"] = "max-age=63072000; includeSubDomains";
  }
  return headers;
}

function hostMatches(originHost: string, candidate: string | null | undefined) {
  if (!candidate) return false;
  for (const part of candidate.split(",")) {
    const value = part.trim().toLowerCase();
    if (!value) continue;
    if (value === originHost) return true;
    const port = value.endsWith(":443") || value.endsWith(":80");
    if (port && value.slice(0, value.lastIndexOf(":")) === originHost) return true;
  }
  return false;
}

/** The public site name is the Host header and the request URL. A proxy's
 * x-forwarded-host can name an internal hop, so it is not enough on its own. */
export function allowedCorsOrigin(origin: string | null, hosts: Array<string | null | undefined>) {
  if (!origin) return null;
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const originHost = url.host.toLowerCase();
  if (hosts.some((host) => hostMatches(originHost, host))) return origin;
  const extra = process.env.APP_WEB_ORIGIN?.trim() || process.env.NEXT_PUBLIC_APP_WEB_URL?.trim();
  if (extra && origin === extra) return origin;
  return null;
}
