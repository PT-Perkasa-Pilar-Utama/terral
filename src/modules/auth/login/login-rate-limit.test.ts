import { describe, it, expect, beforeEach, afterAll, afterEach, spyOn } from "bun:test";
import {
  loginRequest,
  mockRedisExpire,
  mockRedisIncr,
  mockRedisState,
  mockSelect,
  resetLoginMockState,
  restoreLoginEnv,
} from "./login-test.mocks";

// Reset the JWT key cache so our test keypair is used.
const { resetJwtKeyCache } = await import("@/lib/jwt");
resetJwtKeyCache();

const { loginHandler } = await import("./login.handler");
const { LOGIN_RATE_LIMIT_WINDOW_SECONDS, UNKNOWN_CLIENT_IP } = await import("@/lib/rate-limit");
const { logger } = await import("@/lib/logger");

const CLIENT_IP = "203.0.113.10";
const OTHER_CLIENT_IP = "203.0.113.20";
const LOGIN_ATTEMPT_LIMIT = 10;
const CORRECT_PASSWORD = "Admin123!";

async function attemptLogins(ip: string, count: number): Promise<Response[]> {
  const responses: Response[] = [];
  for (let attempt = 0; attempt < count; attempt++) {
    responses.push(await loginHandler(loginRequest(CORRECT_PASSWORD, ip)));
  }
  return responses;
}

describe("loginHandler rate limiting", () => {
  beforeEach(() => {
    resetLoginMockState();
  });

  afterEach(() => {
    globalThis.__useLoginMocks = false;
  });

  afterAll(() => {
    restoreLoginEnv();
  });

  it("reports the remaining quota on a successful attempt", async () => {
    const response = await loginHandler(loginRequest(CORRECT_PASSWORD, CLIENT_IP));

    expect(response.status).toBe(200);
    expect(response.headers.get("X-RateLimit-Limit")).toBe(String(LOGIN_ATTEMPT_LIMIT));
    expect(response.headers.get("X-RateLimit-Remaining")).toBe(String(LOGIN_ATTEMPT_LIMIT - 1));
  });

  it("counts attempts per IP with INCR and starts the window with EXPIRE", async () => {
    await attemptLogins(CLIENT_IP, 2);

    expect(mockRedisIncr).toHaveBeenCalledTimes(2);
    expect(mockRedisIncr).toHaveBeenCalledWith(`rate-limit:login:ip:${CLIENT_IP}`);
    expect(mockRedisExpire).toHaveBeenCalledTimes(1);
    expect(mockRedisExpire).toHaveBeenCalledWith(
      `rate-limit:login:ip:${CLIENT_IP}`,
      LOGIN_RATE_LIMIT_WINDOW_SECONDS,
    );
  });

  it("buckets requests that carry no client IP under one shared key", async () => {
    await loginHandler(loginRequest(CORRECT_PASSWORD));

    expect(mockRedisExpire).toHaveBeenCalledWith(
      `rate-limit:login:ip:${UNKNOWN_CLIENT_IP}`,
      LOGIN_RATE_LIMIT_WINDOW_SECONDS,
    );
  });

  it("rejects an over-limit attempt before the credentials are checked", async () => {
    await attemptLogins(CLIENT_IP, LOGIN_ATTEMPT_LIMIT);
    mockSelect.mockClear();

    await loginHandler(loginRequest(CORRECT_PASSWORD, CLIENT_IP));

    expect(mockSelect).not.toHaveBeenCalled();
  });

  it("does not block a different IP while one IP is rate limited", async () => {
    await attemptLogins(CLIENT_IP, LOGIN_ATTEMPT_LIMIT);

    const response = await loginHandler(loginRequest(CORRECT_PASSWORD, OTHER_CLIENT_IP));

    expect(response.status).toBe(200);
  });

  it("keeps logins working when the Redis counter is unavailable, and logs a warning", async () => {
    mockRedisState.rateIncrFails = true;
    const warn = spyOn(logger, "warn");
    try {
      const response = await loginHandler(loginRequest(CORRECT_PASSWORD, CLIENT_IP));
      expect(response.status).toBe(200);
      expect(response.headers.get("X-RateLimit-Limit")).toBeNull();
      expect(warn).toHaveBeenCalledWith(
        expect.objectContaining({ err: expect.any(Error) }),
        "Redis rate limiting failed. Bypassing.",
      );
    } finally {
      warn.mockRestore();
    }
  });
});
