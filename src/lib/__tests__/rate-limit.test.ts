import { describe, it, expect, beforeEach, mock } from "bun:test";
import { RateLimitedError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";

let counterIncr: (key: string) => Promise<number> = async () => 1;
const counterExpire = mock(async (_key: string, _seconds: number) => 1);
const fakeCounter = {
  incr: (key: string) => counterIncr(key),
  expire: counterExpire,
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
    counterExpire.mockReset();
  });

  it("allows a request that stays within the limit", async () => {
    counterIncr = async () => 2;

    await expect(enforceRateLimit(POLICY, fakeCounter)).resolves.toBeUndefined();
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

  it("fails open when the counter is unavailable", async () => {
    counterIncr = async () => {
      throw new Error("connection refused");
    };

    await expect(enforceRateLimit(POLICY, fakeCounter)).resolves.toBeUndefined();
  });
});
