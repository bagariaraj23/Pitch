import { Redis } from "@upstash/redis";

const hits = new Map<string, number[]>();

const ADDRESS = /^(?:\d{1,3}\.){3}\d{1,3}$|^[0-9a-f:]{2,64}$/i;

let redisClient: Redis | null | undefined;

function redis() {
  if (redisClient !== undefined) return redisClient;
  const url = process.env.REDIS_REST_URL?.trim();
  const token = process.env.REDIS_REST_TOKEN?.trim();
  redisClient = url && token ? new Redis({ url, token }) : null;
  return redisClient;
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
  const remote = redis();
  if (remote) {
    try {
      const count = await remote.eval(
        "local current = redis.call('INCR', KEYS[1]) if current == 1 or redis.call('PTTL', KEYS[1]) < 0 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end return current",
        [`rl:${key}`],
        [String(windowMs)],
      );
      return Number(count) <= limit;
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
