import { Ratelimit } from "@upstash/ratelimit";
import { getRedis } from "@/lib/redis";

const hits = new Map<string, number[]>();
const limiters = new Map<string, Ratelimit>();

const ADDRESS = /^(?:\d{1,3}\.){3}\d{1,3}$|^[0-9a-f:]{2,64}$/i;

function windowDuration(windowMs: number) {
  if (windowMs % 3_600_000 === 0) return `${windowMs / 3_600_000} h` as const;
  if (windowMs % 60_000 === 0) return `${windowMs / 60_000} m` as const;
  if (windowMs % 1000 === 0) return `${windowMs / 1000} s` as const;
  return `${windowMs} ms` as const;
}

function limiterFor(limit: number, windowMs: number) {
  const redis = getRedis();
  if (!redis) return null;
  const id = `${limit}:${windowMs}`;
  let limiter = limiters.get(id);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.fixedWindow(limit, windowDuration(windowMs)),
      prefix: "uphaar",
      ephemeralCache: new Map(),
      timeout: 1000,
    });
    limiters.set(id, limiter);
  }
  return limiter;
}

function memoryLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((at) => now - at < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    const oldest = hits.keys().next().value;
    if (oldest) hits.delete(oldest);
  }
  return true;
}

/**
 * Shared window when Redis is configured, so a second server cannot reset the count.
 * One instance still limits itself when Redis is unset.
 */
export async function rateLimit(key: string, limit: number, windowMs: number) {
  const limiter = limiterFor(limit, windowMs);
  if (limiter) {
    try {
      const { success } = await limiter.limit(key);
      return success;
    } catch {
      return memoryLimit(key, limit, windowMs);
    }
  }
  return memoryLimit(key, limit, windowMs);
}

const TRUSTED_ADDRESS_HEADERS = [
  "x-vercel-forwarded-for",
  "cf-connecting-ip",
  "fly-client-ip",
  "true-client-ip",
  "x-real-ip",
];

function addresses(header: string | null) {
  if (!header) return [];
  return header
    .split(",")
    .map((part) => part.trim())
    .filter((part) => ADDRESS.test(part));
}

/**
 * The visitor, when a platform header or a proxy-appended forwarding list names them.
 * Missing that information returns null. Callers then skip the address bucket
 * instead of counting every visitor as one person.
 */
export function clientAddress(request: Request) {
  for (const name of TRUSTED_ADDRESS_HEADERS) {
    const ip = addresses(request.headers.get(name))[0];
    if (ip) return ip;
  }
  const forwarded = addresses(request.headers.get("x-forwarded-for"));
  return forwarded.at(-1) ?? null;
}

/** An address-wide limit. With no address, the request is not added to a shared bucket. */
export async function rateLimitAddress(request: Request, prefix: string, limit: number, windowMs: number) {
  const address = clientAddress(request);
  if (!address) return true;
  return rateLimit(`${prefix}:${address}`, limit, windowMs);
}
