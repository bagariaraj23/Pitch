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

export function allowedCorsOrigin(origin: string | null, host: string | null) {
  if (!origin || !host) return null;
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return null;
  }
  if (url.host === host) return origin;
  const extra = process.env.APP_WEB_ORIGIN?.trim() || process.env.NEXT_PUBLIC_APP_WEB_URL?.trim();
  if (extra && origin === extra) return origin;
  return null;
}
