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

/**
 * The address Vercel attaches. A visitor can set X-Forwarded-For to anything, so that header is ignored.
 */
export function clientAddress(request: Request) {
  const header = request.headers.get("x-vercel-forwarded-for");
  const ip = header?.split(",")[0]?.trim() ?? "";
  if (ADDRESS.test(ip)) return ip;
  return "direct";
}
