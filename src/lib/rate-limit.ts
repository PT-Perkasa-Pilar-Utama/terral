import {
  RATE_LIMIT_LIMIT_HEADER,
  RATE_LIMIT_REMAINING_HEADER,
  RateLimitedError,
} from "@/lib/errors";
import { logger } from "@/lib/logger";
import { redis } from "@/lib/redis";

export type RateLimitPolicy = {
  key: string;
  maxRequests: number;
  windowSeconds: number;
  message: string;
};

export type RateLimitResult = {
  limit: number;
  remaining: number;
};

export const EXPORT_RATE_LIMIT_MAX = 5;
export const EXPORT_RATE_LIMIT_WINDOW_SECONDS = 60;
export const LOGIN_RATE_LIMIT_WINDOW_SECONDS = 15 * 60;

// Client IP for requests that carry neither X-Forwarded-For nor X-Real-IP.
export const UNKNOWN_CLIENT_IP = "unknown";

// The subset of the Redis client the limiter uses. Callers may pass their own
// counter; the default is the shared Redis client.
export type RateLimitCounter = {
  incr: (key: string) => Promise<number>;
  decr: (key: string) => Promise<number>;
  expire: (key: string, seconds: number) => Promise<unknown>;
  ttl: (key: string) => Promise<number>;
};

/**
 * Fixed-window rate limit backed by Redis: INCR on every call, EXPIRE on the
 * first call of a window. Throws RateLimitedError once the caller exceeds
 * `maxRequests` inside the window, carrying the limit and Retry-After seconds.
 * Otherwise returns the remaining quota. A Redis outage fails open (logged) and
 * returns null, so a request never fails only because the limiter is down.
 */
export async function enforceRateLimit(
  policy: RateLimitPolicy,
  counter: RateLimitCounter = redis,
): Promise<RateLimitResult | null> {
  let count: number;
  try {
    count = await counter.incr(policy.key);
    if (count === 1) {
      await counter.expire(policy.key, policy.windowSeconds);
    }
  } catch (redisErr) {
    logger.warn({ err: redisErr }, "Redis rate limiting failed. Bypassing.");
    return null;
  }

  if (count > policy.maxRequests) {
    const retryAfterSeconds = await readRetryAfterSeconds(policy, counter);
    throw new RateLimitedError(policy.message, {
      limit: policy.maxRequests,
      retryAfterSeconds,
    });
  }

  return { limit: policy.maxRequests, remaining: Math.max(0, policy.maxRequests - count) };
}

// Seconds until the window resets. A key that lost its expiry (the process died
// between INCR and EXPIRE) gets a fresh window, so it cannot block forever. If the
// lookup fails, the request is still rejected, with the full window.
async function readRetryAfterSeconds(
  policy: RateLimitPolicy,
  counter: RateLimitCounter,
): Promise<number> {
  try {
    const ttl = await counter.ttl(policy.key);
    if (ttl < 0) {
      await counter.expire(policy.key, policy.windowSeconds);
      return policy.windowSeconds;
    }
    return ttl > 0 ? ttl : policy.windowSeconds;
  } catch (redisErr) {
    logger.warn({ err: redisErr }, "Redis rate limit TTL lookup failed. Using full window.");
    return policy.windowSeconds;
  }
}

// Cancels a prior optimistic increment (for example, a login attempt that
// turned out to succeed) so it does not consume a failure-only budget. Never
// throws: a failed refund just leaves the bucket one attempt higher than
// ideal until the window resets, which this limiter already treats as
// acceptable everywhere else it fails open.
export async function refundRateLimit(
  key: string,
  counter: RateLimitCounter = redis,
): Promise<void> {
  try {
    await counter.decr(key);
  } catch (redisErr) {
    logger.warn({ err: redisErr }, "Redis rate limit refund failed. Bucket stays charged.");
  }
}

// Quota headers for a response. A null result (the limiter was unavailable) yields
// none. Rejected requests carry the same two headers, set by RateLimitedError.
export function rateLimitHeaders(result: RateLimitResult | null): Record<string, string> {
  if (result === null) return {};
  return {
    [RATE_LIMIT_LIMIT_HEADER]: String(result.limit),
    [RATE_LIMIT_REMAINING_HEADER]: String(result.remaining),
  };
}
