import { getRedis } from "@/lib/redis";

type Entry = { value: string; exp: number };
const memory = new Map<string, Entry>();

export async function cacheGet(key: string): Promise<string | null> {
  const hit = memory.get(key);
  if (hit && hit.exp > Date.now()) return hit.value;
  if (hit) memory.delete(key);

  const redis = getRedis();
  if (!redis) return null;
  try {
    const value = await redis.get<string>(key);
    if (typeof value === "string") {
      memory.set(key, { value, exp: Date.now() + 20_000 });
      return value;
    }
  } catch {
    return null;
  }
  return null;
}

export async function cacheSet(key: string, value: string, ttlSeconds = 20) {
  memory.set(key, { value, exp: Date.now() + ttlSeconds * 1000 });
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(key, value, { ex: ttlSeconds });
  } catch {
    // Memory cache still serves the request when Redis is down.
  }
}

export async function cacheDel(key: string) {
  memory.delete(key);
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.del(key);
  } catch {
    // ignore
  }
}
