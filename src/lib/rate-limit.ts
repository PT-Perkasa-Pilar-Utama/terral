import { RateLimitedError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { redis } from "@/lib/redis";

export type RateLimitPolicy = {
  key: string;
  maxRequests: number;
  windowSeconds: number;
  message: string;
};

export const EXPORT_RATE_LIMIT_MAX = 5;
export const EXPORT_RATE_LIMIT_WINDOW_SECONDS = 60;

// The subset of the Redis client the limiter uses. Callers may pass their own
// counter; the default is the shared Redis client.
export type RateLimitCounter = {
  incr: (key: string) => Promise<number>;
  expire: (key: string, seconds: number) => Promise<unknown>;
};

/**
 * Fixed-window rate limit backed by Redis. Throws RateLimitedError once the
 * caller exceeds `maxRequests` inside the window. A Redis outage fails open
 * (logged), so an export never fails only because the limiter is down.
 */
export async function enforceRateLimit(
  policy: RateLimitPolicy,
  counter: RateLimitCounter = redis,
): Promise<void> {
  try {
    const count = await counter.incr(policy.key);
    if (count === 1) {
      await counter.expire(policy.key, policy.windowSeconds);
    }
    if (count > policy.maxRequests) {
      throw new RateLimitedError(policy.message);
    }
  } catch (redisErr) {
    if (redisErr instanceof RateLimitedError) {
      throw redisErr;
    }
    logger.warn({ err: redisErr }, "Redis rate limiting failed. Bypassing.");
  }
}
