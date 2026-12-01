import { describe, it, expect, beforeEach, mock, spyOn } from "bun:test";
import { RateLimitedError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { enforceRateLimit, rateLimitHeaders, refundRateLimit } from "@/lib/rate-limit";

let counterIncr: (key: string) => Promise<number> = async () => 1;
let counterTtl: (key: string) => Promise<number> = async () => 60;
const counterExpire = mock(async (_key: string, _seconds: number) => 1);
const counterDecr = mock(async (_key: string) => 0);
const fakeCounter = {
  incr: (key: string) => counterIncr(key),
  decr: counterDecr,
  expire: counterExpire,
  ttl: (key: string) => counterTtl(key),
};

const POLICY = {
  key: "rate-limit:test:user-1",
  maxRequests: 2,
  windowSeconds: 60,
  message: "Terlalu sering. Coba lagi nanti.",
};

describe("enforceRateLimit", () => {
  beforeEach(() => {
    counterIncr = async () => 1;
    counterTtl = async () => 60;
    counterExpire.mockReset();
    counterDecr.mockReset();
  });

  it("returns the remaining quota for a request within the limit", async () => {
    counterIncr = async () => 1;

    await expect(enforceRateLimit(POLICY, fakeCounter)).resolves.toEqual({
      limit: 2,
      remaining: 1,
    });
  });

  it("reports no remaining quota on the last allowed request", async () => {
    counterIncr = async () => 2;

    await expect(enforceRateLimit(POLICY, fakeCounter)).resolves.toEqual({
      limit: 2,
      remaining: 0,
    });
  });

  it("starts the window with an expiry on the first request", async () => {
    await enforceRateLimit(POLICY, fakeCounter);

    expect(counterExpire).toHaveBeenCalledWith(POLICY.key, POLICY.windowSeconds);
  });

  it("keeps the existing window on later requests", async () => {
    counterIncr = async () => 2;

    await enforceRateLimit(POLICY, fakeCounter);

    expect(counterExpire).not.toHaveBeenCalled();
  });

  it("throws RateLimitedError with the policy message past the limit", async () => {
    counterIncr = async () => 3;

    await expect(enforceRateLimit(POLICY, fakeCounter)).rejects.toThrow(RateLimitedError);
    await expect(enforceRateLimit(POLICY, fakeCounter)).rejects.toThrow(POLICY.message);
  });

  it("sets Retry-After from the window's remaining TTL", async () => {
    counterIncr = async () => 3;
    counterTtl = async () => 37;

    await expect(enforceRateLimit(POLICY, fakeCounter)).rejects.toMatchObject({
      code: "RATE_LIMITED",
      status: 429,
      headers: {
        "X-RateLimit-Limit": "2",
        "X-RateLimit-Remaining": "0",
        "Retry-After": "37",
      },
    });
    expect(counterExpire).not.toHaveBeenCalled();
  });

  it("restores the expiry of a key that lost it and uses the full window for Retry-After", async () => {
    counterIncr = async () => 3;
    counterTtl = async () => -1;

    await expect(enforceRateLimit(POLICY, fakeCounter)).rejects.toMatchObject({
      headers: { "Retry-After": "60" },
    });
    expect(counterExpire).toHaveBeenCalledWith(POLICY.key, POLICY.windowSeconds);
  });

  it("still rejects past the limit with the full window when the TTL lookup fails", async () => {
    counterIncr = async () => 3;
    counterTtl = async () => {
      throw new Error("connection reset");
    };

    await expect(enforceRateLimit(POLICY, fakeCounter)).rejects.toMatchObject({
      code: "RATE_LIMITED",
      headers: { "Retry-After": "60" },
    });
  });

  it("fails open and returns null when the counter is unavailable, and logs a warning", async () => {
    counterIncr = async () => {
      throw new Error("connection refused");
    };
    const warn = spyOn(logger, "warn");
    try {
      await expect(enforceRateLimit(POLICY, fakeCounter)).resolves.toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(
        expect.objectContaining({ err: expect.any(Error) }),
        "Redis rate limiting failed. Bypassing.",
      );
    } finally {
      warn.mockRestore();
    }
  });

  it("fails open and returns null when the first expiry cannot be set", async () => {
    counterExpire.mockImplementationOnce(async () => {
      throw new Error("connection refused");
    });

    await expect(enforceRateLimit(POLICY, fakeCounter)).resolves.toBeNull();
  });
});

describe("refundRateLimit", () => {
  beforeEach(() => {
    counterDecr.mockReset();
  });

  it("decrements the counter", async () => {
    counterDecr.mockImplementationOnce(async () => 0);
    await refundRateLimit(POLICY.key, fakeCounter);
    expect(counterDecr).toHaveBeenCalledWith(POLICY.key);
  });

  it("fails silently and logs a warning when the counter is unavailable", async () => {
    counterDecr.mockImplementationOnce(async () => {
      throw new Error("connection refused");
    });
    const warn = spyOn(logger, "warn");
    try {
      await expect(refundRateLimit(POLICY.key, fakeCounter)).resolves.toBeUndefined();
      expect(warn).toHaveBeenCalledWith(
        expect.objectContaining({ err: expect.any(Error) }),
        "Redis rate limit refund failed. Bucket stays charged.",
      );
    } finally {
      warn.mockRestore();
    }
  });
});

describe("rateLimitHeaders", () => {
  it("maps the quota to X-RateLimit-Limit and X-RateLimit-Remaining", () => {
    expect(rateLimitHeaders({ limit: 10, remaining: 7 })).toEqual({
      "X-RateLimit-Limit": "10",
      "X-RateLimit-Remaining": "7",
    });
  });

  it("returns no headers when the limiter gave no quota", () => {
    expect(rateLimitHeaders(null)).toEqual({});
  });
});
