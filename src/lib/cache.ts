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
  } catch {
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
  } catch {
    // Gracefully ignore write failures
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
  } catch {
    // Gracefully ignore invalidation failures
  }
}

/**
 * Centralized relationship map for cascade cache invalidation.
 * Mutations to parent master-data entities automatically clear caches for all child tables that JOIN them.
 */
export const CACHE_RELATIONSHIP_MAP: Record<string, string[]> = {
  categories: [
    "mdcache:categories:*",
    "mdcache:customers:*",
    "mdcache:materials:*",
    "mdcache:suppliers:*",
    "mdcache:vehicles:*",
    "mdcache:travel-allowance-rates:*",
  ],
  suppliers: ["mdcache:suppliers:*", "mdcache:vehicles:*"],
  locations: ["mdcache:locations:*", "mdcache:travel-allowance-rates:*"],
  customers: ["mdcache:customers:*"],
  materials: ["mdcache:materials:*"],
  vehicles: ["mdcache:vehicles:*"],
  drivers: ["mdcache:drivers:*"],
  "travel-allowance-rates": ["mdcache:travel-allowance-rates:*"],
};

const ENTITY_SINGULAR_ALIASES: Record<string, string> = {
  category: "categories",
  supplier: "suppliers",
  location: "locations",
  driver: "drivers",
  material: "materials",
  vehicle: "vehicles",
  "travel-allowance-rate": "travel-allowance-rates",
  customer: "customers",
};

/**
 * Normalizes input entity string defensively:
 * strips leading 'mdcache:', trailing ':*', trims, lowercases, and maps singular aliases.
 */
export function normalizeCacheEntity(entity: string): string {
  let normalized = entity.trim().toLowerCase();
  if (normalized.startsWith("mdcache:")) {
    normalized = normalized.slice("mdcache:".length);
  }
  if (normalized.endsWith(":*")) {
    normalized = normalized.slice(0, -2);
  }
  return ENTITY_SINGULAR_ALIASES[normalized] ?? normalized;
}

/**
 * Invalidate all cache namespaces related to an entity.
 * Fails silently if Redis is offline or invalidation errors.
 */
export async function invalidateCascadeCache(entity: string): Promise<void> {
  try {
    const normalizedEntity = normalizeCacheEntity(entity);
    const patterns = CACHE_RELATIONSHIP_MAP[normalizedEntity] ?? [`mdcache:${normalizedEntity}:*`];
    await Promise.all(patterns.map((pattern) => invalidateCacheNamespace(pattern)));
  } catch {
    // Gracefully ignore invalidation failures
  }
}
