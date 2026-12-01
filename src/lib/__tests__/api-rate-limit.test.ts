import { describe, it, expect, beforeEach, spyOn } from "bun:test";
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from "@terral/shared";
import {
  accessTokenFor,
  apiRequest,
  BUCKET_KEY,
  CLIENT_IP,
  expiredTokenFor,
  forgedTokenFor,
  MASTER_DATA_PATH,
  mockExpire,
  mockIncr,
  PATH,
  redisState,
  refreshTokenFor,
  resetRedisState,
  RETRY_AFTER_SECONDS,
} from "./api-rate-limit.test-helpers";

// Loaded after the helper, whose mock.module binds the limiter to the stubbed Redis client.
const { applyApiRateLimit, isRateLimitedApiPath, rateLimitIdentity } =
  await import("@/lib/api-rate-limit");
const { config } = await import("@/lib/config");
const { resetJwtKeyCache } = await import("@/lib/jwt");
const { logger } = await import("@/lib/logger");
const { UNKNOWN_CLIENT_IP } = await import("@/lib/rate-limit");

resetJwtKeyCache();

const LIMIT = config.RATE_LIMIT_DEFAULT_RPM;
const AUTOCOMPLETE_LIMIT = config.RATE_LIMIT_AUTOCOMPLETE_RPM;

describe("isRateLimitedApiPath", () => {
  it("limits API routes under /api/v1/", () => {
    expect(isRateLimitedApiPath("/api/v1/work-orders")).toBe(true);
    expect(isRateLimitedApiPath("/api/v1/docs")).toBe(true);
  });

  it("exempts the health endpoint and its sub-paths", () => {
    expect(isRateLimitedApiPath("/api/v1/health")).toBe(false);
    expect(isRateLimitedApiPath("/api/v1/health/")).toBe(false);
    expect(isRateLimitedApiPath("/api/v1/health/db")).toBe(false);
  });

  it("still limits paths that only start with the health segment", () => {
    expect(isRateLimitedApiPath("/api/v1/healthz")).toBe(true);
  });

  it("does not limit paths outside /api/v1/", () => {
    expect(isRateLimitedApiPath("/work-orders/ongoing")).toBe(false);
    expect(isRateLimitedApiPath("/_next/static/chunk.js")).toBe(false);
    expect(isRateLimitedApiPath("/favicon.ico")).toBe(false);
  });
});

describe("rateLimitIdentity", () => {
  it("keys an anonymous request by its first forwarded client IP", async () => {
    const req = apiRequest(PATH, { "x-forwarded-for": `${CLIENT_IP}, 10.0.0.1` });
    await expect(rateLimitIdentity(req)).resolves.toBe(`ip:${CLIENT_IP}`);
  });

  it("uses the shared unknown bucket when no client IP header is present", async () => {
    await expect(rateLimitIdentity(apiRequest(PATH))).resolves.toBe(`ip:${UNKNOWN_CLIENT_IP}`);
  });

  it("keys a request with a valid bearer token by user id", async () => {
    const token = await accessTokenFor("user-42");
    const req = apiRequest(PATH, {
      authorization: `Bearer ${token}`,
      "x-forwarded-for": CLIENT_IP,
    });
    await expect(rateLimitIdentity(req)).resolves.toBe("user:user-42");
  });

  it("keys a request with a valid access cookie by user id", async () => {
    const token = await accessTokenFor("user-43");
    const req = apiRequest(PATH, { cookie: `${ACCESS_COOKIE_NAME}=${token}` });
    await expect(rateLimitIdentity(req)).resolves.toBe("user:user-43");
  });

  it("falls back to the client IP for a forged token", async () => {
    const token = await forgedTokenFor("victim-user");
    const req = apiRequest(PATH, {
      authorization: `Bearer ${token}`,
      "x-forwarded-for": CLIENT_IP,
    });
    await expect(rateLimitIdentity(req)).resolves.toBe(`ip:${CLIENT_IP}`);
  });

  it("falls back to the client IP for an expired token", async () => {
    const token = await expiredTokenFor("user-44");
    const req = apiRequest(PATH, {
      authorization: `Bearer ${token}`,
      "x-forwarded-for": CLIENT_IP,
    });
    await expect(rateLimitIdentity(req)).resolves.toBe(`ip:${CLIENT_IP}`);
  });

  it("falls back to the client IP for a malformed token", async () => {
    const req = apiRequest(PATH, {
      authorization: "Bearer not.a.real.token",
      "x-forwarded-for": CLIENT_IP,
    });
    await expect(rateLimitIdentity(req)).resolves.toBe(`ip:${CLIENT_IP}`);
  });

  it("keys a request with no access token but a valid refresh cookie by user id", async () => {
    const refreshToken = await refreshTokenFor("user-45");
    const req = apiRequest(PATH, {
      cookie: `${REFRESH_COOKIE_NAME}=${refreshToken}`,
      "x-forwarded-for": CLIENT_IP,
    });
    await expect(rateLimitIdentity(req)).resolves.toBe("user:user-45");
  });

  it("keys a POST /auth/refresh request by user id via the refresh cookie when the access token expired", async () => {
    const accessToken = await expiredTokenFor("user-46");
    const refreshToken = await refreshTokenFor("user-46");
    const req = apiRequest(
      "/api/v1/auth/refresh",
      {
        cookie: `${ACCESS_COOKIE_NAME}=${accessToken}; ${REFRESH_COOKIE_NAME}=${refreshToken}`,
        "x-forwarded-for": CLIENT_IP,
      },
      "POST",
    );
    await expect(rateLimitIdentity(req)).resolves.toBe("user:user-46");
  });

  it("falls back to the client IP when both the access and refresh tokens are invalid", async () => {
    const req = apiRequest(PATH, {
      cookie: `${REFRESH_COOKIE_NAME}=not.a.real.token`,
      "x-forwarded-for": CLIENT_IP,
    });
    await expect(rateLimitIdentity(req)).resolves.toBe(`ip:${CLIENT_IP}`);
  });
});

describe("applyApiRateLimit", () => {
  beforeEach(resetRedisState);

  it("counts requests in a fixed 60-second window keyed by client IP", async () => {
    await applyApiRateLimit(apiRequest(PATH, { "x-forwarded-for": CLIENT_IP }));

    expect(mockIncr).toHaveBeenCalledWith(BUCKET_KEY);
    expect(mockExpire).toHaveBeenCalledWith(BUCKET_KEY, 60);
  });

  it("allows RATE_LIMIT_DEFAULT_RPM requests a minute and blocks the next one with 429", async () => {
    for (let sent = 1; sent <= LIMIT; sent += 1) {
      const outcome = await applyApiRateLimit(apiRequest(PATH, { "x-forwarded-for": CLIENT_IP }));
      expect(outcome.blocked).toBeNull();
      expect(outcome.headers).toEqual({
        "X-RateLimit-Limit": String(LIMIT),
        "X-RateLimit-Remaining": String(LIMIT - sent),
      });
    }

    const over = await applyApiRateLimit(apiRequest(PATH, { "x-forwarded-for": CLIENT_IP }));
    expect(over.headers).toEqual({});
    expect(over.blocked?.status).toBe(429);
    expect(over.blocked?.headers.get("Retry-After")).toBe(String(RETRY_AFTER_SECONDS));
    expect(over.blocked?.headers.get("X-RateLimit-Limit")).toBe(String(LIMIT));
    expect(over.blocked?.headers.get("X-RateLimit-Remaining")).toBe("0");
  });

  it("returns the RATE_LIMITED envelope in the 429 body", async () => {
    redisState.counters.set(BUCKET_KEY, LIMIT);
    const outcome = await applyApiRateLimit(apiRequest(PATH, { "x-forwarded-for": CLIENT_IP }));

    await expect(outcome.blocked?.json()).resolves.toEqual({
      success: false,
      error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan. Coba lagi nanti." },
    });
  });

  it("counts each client IP in its own bucket", async () => {
    redisState.counters.set(BUCKET_KEY, LIMIT);
    const other = await applyApiRateLimit(apiRequest(PATH, { "x-forwarded-for": "198.51.100.20" }));

    expect(other.blocked).toBeNull();
  });

  it("fails open when Redis is down: allowed, with no quota headers, and logs a warning", async () => {
    redisState.down = true;
    const warn = spyOn(logger, "warn");
    try {
      const outcome = await applyApiRateLimit(apiRequest(PATH, { "x-forwarded-for": CLIENT_IP }));
      expect(outcome).toEqual({ blocked: null, headers: {} });
      expect(warn).toHaveBeenCalledWith(
        expect.objectContaining({ err: expect.any(Error) }),
        "Redis rate limiting failed. Bypassing.",
      );
    } finally {
      warn.mockRestore();
    }
  });

  it("keys a verified token by user id, so one user shares a quota across client IPs", async () => {
    const token = await accessTokenFor("user-42");
    const fromIp = (ip: string) =>
      apiRequest(PATH, { authorization: `Bearer ${token}`, "x-forwarded-for": ip });

    for (let sent = 1; sent <= LIMIT; sent += 1) {
      const outcome = await applyApiRateLimit(fromIp(CLIENT_IP));
      expect(outcome.blocked).toBeNull();
    }
    const fromOtherIp = await applyApiRateLimit(fromIp("198.51.100.20"));

    expect(mockIncr).toHaveBeenCalledWith("rate-limit:api:user:user-42");
    expect(fromOtherIp.blocked?.status).toBe(429);
  });

  it("limits master-data reads to RATE_LIMIT_AUTOCOMPLETE_RPM in their own bucket", async () => {
    const autocompleteKey = `rate-limit:api:autocomplete:ip:${CLIENT_IP}`;
    redisState.counters.set(autocompleteKey, AUTOCOMPLETE_LIMIT);

    const outcome = await applyApiRateLimit(
      apiRequest(MASTER_DATA_PATH, { "x-forwarded-for": CLIENT_IP }),
    );

    expect(mockIncr).toHaveBeenCalledWith(autocompleteKey);
    expect(outcome.blocked?.status).toBe(429);
    expect(outcome.blocked?.headers.get("X-RateLimit-Limit")).toBe(String(AUTOCOMPLETE_LIMIT));
  });

  it("counts master-data writes against the default bucket", async () => {
    await applyApiRateLimit(apiRequest(MASTER_DATA_PATH, { "x-forwarded-for": CLIENT_IP }, "POST"));

    expect(mockIncr).toHaveBeenCalledWith(BUCKET_KEY);
  });

  it("counts the login route in the global bucket but withholds its quota headers", async () => {
    const outcome = await applyApiRateLimit(
      apiRequest("/api/v1/auth/login", { "x-forwarded-for": CLIENT_IP }, "POST"),
    );

    expect(outcome).toEqual({ blocked: null, headers: {} });
    expect(mockIncr).toHaveBeenCalledWith(BUCKET_KEY);
  });

  it("withholds quota headers from the dynamic reporting export route", async () => {
    const outcome = await applyApiRateLimit(
      apiRequest("/api/v1/reporting/sale-material/export", { "x-forwarded-for": CLIENT_IP }),
    );

    expect(outcome).toEqual({ blocked: null, headers: {} });
    expect(mockIncr).toHaveBeenCalledWith(BUCKET_KEY);
  });

  it("still sends quota headers for reporting reads that are not the export", async () => {
    const outcome = await applyApiRateLimit(
      apiRequest("/api/v1/reporting/sale-material", { "x-forwarded-for": CLIENT_IP }),
    );

    expect(outcome.headers).toEqual({
      "X-RateLimit-Limit": String(LIMIT),
      "X-RateLimit-Remaining": String(LIMIT - 1),
    });
  });
});
