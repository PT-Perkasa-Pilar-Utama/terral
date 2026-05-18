import { redis } from "./redis";

/**
 * Get cached JSON data from Redis by key.
 * Gracefully returns null if Redis is offline or parsing fails.
 */
export async function getCached<T>(key: string): Promise<T | null> {
  try {
    const cached = await redis.get(key);
    if (!cached) return null;
    const parsed: T = JSON.parse(cached);
    return parsed;
  } catch (error) {
    console.error("[Cache] Failed to read key from store:", error);
    return null;
  }
}

/**
 * Set JSON data in Redis with a TTL in seconds.
 * Gracefully logs and ignores failures to write to Redis.
 */
export async function setCached<T>(key: string, value: T, ttlSeconds = 60): Promise<void> {
  try {
    const data = JSON.stringify(value);
    await redis.set(key, data, "EX", ttlSeconds);
  } catch (error) {
    console.error("[Cache] Failed to write key to store:", error);
  }
}

/**
 * Invalidate an entire cache namespace atomically using Lua script.
 * e.g., pass pattern "mdcache:customers:*" to delete all customer cache keys.
 */
export async function invalidateCacheNamespace(pattern: string): Promise<void> {
  try {
    const luaScript = `
      local keys = redis.call('keys', ARGV[1])
      if #keys > 0 then
        return redis.call('del', unpack(keys))
      else
        return 0
      end
    `;
    await redis.send("EVAL", [luaScript, "0", pattern]);
  } catch (error) {
    console.error("[Cache] Failed to invalidate namespace:", error);
  }
}
