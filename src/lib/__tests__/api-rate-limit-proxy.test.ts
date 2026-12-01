import { describe, it, expect, beforeEach } from "bun:test";
import {
  apiRequest,
  BUCKET_KEY,
  CLIENT_IP,
  mockIncr,
  PATH,
  redisState,
  resetRedisState,
  RETRY_AFTER_SECONDS,
} from "./api-rate-limit.test-helpers";

// Loaded after the helper, whose mock.module binds the limiter to the stubbed Redis client.
const { proxy } = await import("@/proxy");
const { config } = await import("@/lib/config");

const LIMIT = config.RATE_LIMIT_DEFAULT_RPM;

describe("proxy", () => {
  beforeEach(resetRedisState);

  it("adds quota and security headers to an allowed API response", async () => {
    const res = await proxy(apiRequest(PATH, { "x-forwarded-for": CLIENT_IP }));

    expect(res.status).toBe(200);
    expect(res.headers.get("X-RateLimit-Limit")).toBe(String(LIMIT));
    expect(res.headers.get("X-RateLimit-Remaining")).toBe(String(LIMIT - 1));
    expect(res.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(res.headers.get("Strict-Transport-Security")).toBe(
      "max-age=31536000; includeSubDomains",
    );
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("answers an over-limit request with 429 that keeps the request id and security headers", async () => {
    redisState.counters.set(BUCKET_KEY, LIMIT);
    const res = await proxy(
      apiRequest(PATH, { "x-forwarded-for": CLIENT_IP, "x-request-id": "req-123" }),
    );

    expect(res.status).toBe(429);
    expect(res.headers.get("x-request-id")).toBe("req-123");
    expect(res.headers.get("Retry-After")).toBe(String(RETRY_AFTER_SECONDS));
    expect(res.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(res.headers.get("Strict-Transport-Security")).toBe(
      "max-age=31536000; includeSubDomains",
    );
  });

  it("lets requests through without quota headers when Redis is down", async () => {
    redisState.down = true;
    const res = await proxy(apiRequest(PATH, { "x-forwarded-for": CLIENT_IP }));

    expect(res.status).toBe(200);
    expect(res.headers.get("X-RateLimit-Limit")).toBeNull();
  });

  it("leaves the login route's own quota headers in place", async () => {
    // Next keeps the proxy's headers and drops same-named ones from the route, so the
    // proxy must not set X-RateLimit-* here. The login route sets its own 10-per-15-minute quota.
    const res = await proxy(
      apiRequest("/api/v1/auth/login", { "x-forwarded-for": CLIENT_IP }, "POST"),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("X-RateLimit-Limit")).toBeNull();
    expect(res.headers.get("X-RateLimit-Remaining")).toBeNull();
    expect(mockIncr).toHaveBeenCalledWith(BUCKET_KEY);
  });

  it("skips the limiter for health checks and non-API paths", async () => {
    const health = await proxy(apiRequest("/api/v1/health", { "x-forwarded-for": CLIENT_IP }));
    const page = await proxy(apiRequest("/work-orders/ongoing", { "x-forwarded-for": CLIENT_IP }));

    expect(health.headers.get("X-RateLimit-Limit")).toBeNull();
    expect(page.headers.get("X-RateLimit-Limit")).toBeNull();
    expect(mockIncr).not.toHaveBeenCalled();
  });
});
