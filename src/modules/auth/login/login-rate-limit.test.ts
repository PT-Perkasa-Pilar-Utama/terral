import { describe, it, expect, beforeEach, afterAll, afterEach, spyOn } from "bun:test";
import {
  loginRequest,
  mockRedisDecr,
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
const { config } = await import("@/lib/config");
const { logger } = await import("@/lib/logger");

const CLIENT_IP = "203.0.113.10";
const OTHER_CLIENT_IP = "203.0.113.20";
const IP_LIMIT = config.RATE_LIMIT_LOGIN_IP_PER_15M;
const USERNAME_LIMIT = config.RATE_LIMIT_LOGIN_USERNAME_PER_15M;
const CORRECT_PASSWORD = "Admin123!";
const WRONG_PASSWORD = "wrong-password";

async function attemptLogins(
  password: string,
  ip: string,
  count: number,
  username?: string,
): Promise<Response[]> {
  const responses: Response[] = [];
  for (let attempt = 0; attempt < count; attempt++) {
    responses.push(await loginHandler(loginRequest(password, ip, username)));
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

  it("reports the username bucket's remaining quota on a successful attempt", async () => {
    const response = await loginHandler(loginRequest(CORRECT_PASSWORD, CLIENT_IP));

    expect(response.status).toBe(200);
    expect(response.headers.get("X-RateLimit-Limit")).toBe(String(USERNAME_LIMIT));
    expect(response.headers.get("X-RateLimit-Remaining")).toBe(String(USERNAME_LIMIT - 1));
  });

  it("refunds both buckets on success, so repeated correct logins never trip the limit", async () => {
    const responses = await attemptLogins(
      CORRECT_PASSWORD,
      CLIENT_IP,
      IP_LIMIT + USERNAME_LIMIT + 5,
    );

    for (const response of responses) {
      expect(response.status).toBe(200);
    }
  });

  it("counts a failed attempt against both the IP and username buckets", async () => {
    await loginHandler(loginRequest(WRONG_PASSWORD, CLIENT_IP));

    expect(mockRedisIncr).toHaveBeenCalledWith(`rate-limit:login:ip:${CLIENT_IP}`);
    expect(mockRedisIncr).toHaveBeenCalledWith("rate-limit:login:username:Admin1");
    expect(mockRedisDecr).not.toHaveBeenCalled();
  });

  it("refunds the IP bucket for a validation error, and never reaches the username bucket", async () => {
    const response = await loginHandler(loginRequest(CORRECT_PASSWORD, CLIENT_IP, ""));

    expect(response.status).toBe(400);
    expect(mockRedisIncr).toHaveBeenCalledWith(`rate-limit:login:ip:${CLIENT_IP}`);
    expect(mockRedisDecr).toHaveBeenCalledWith(`rate-limit:login:ip:${CLIENT_IP}`);
    expect(mockRedisIncr).toHaveBeenCalledTimes(1);
  });

  it("starts the IP window with EXPIRE on the first failed attempt", async () => {
    await attemptLogins(WRONG_PASSWORD, CLIENT_IP, 2);

    expect(mockRedisExpire).toHaveBeenCalledWith(
      `rate-limit:login:ip:${CLIENT_IP}`,
      LOGIN_RATE_LIMIT_WINDOW_SECONDS,
    );
  });

  it("buckets requests that carry no client IP under one shared key", async () => {
    await loginHandler(loginRequest(WRONG_PASSWORD, undefined));

    expect(mockRedisExpire).toHaveBeenCalledWith(
      `rate-limit:login:ip:${UNKNOWN_CLIENT_IP}`,
      LOGIN_RATE_LIMIT_WINDOW_SECONDS,
    );
  });

  it("rejects the IP bucket once enough failures accumulate, before the DB is queried", async () => {
    // Different usernames so none of them individually trips the username limit.
    for (let i = 0; i < IP_LIMIT; i++) {
      await loginHandler(loginRequest(WRONG_PASSWORD, CLIENT_IP, `nonexistent-${i}`));
    }
    mockSelect.mockClear();

    const rejected = await loginHandler(
      loginRequest(WRONG_PASSWORD, CLIENT_IP, "nonexistent-last"),
    );

    expect(rejected.status).toBe(429);
    await expect(rejected.json()).resolves.toMatchObject({ error: { code: "RATE_LIMITED" } });
    expect(mockSelect).not.toHaveBeenCalled();
  });

  it("rejects the username bucket across different IPs, before the IP limit is reached", async () => {
    for (let i = 0; i < USERNAME_LIMIT; i++) {
      await loginHandler(loginRequest(WRONG_PASSWORD, `203.0.113.${50 + i}`));
    }

    const rejected = await loginHandler(loginRequest(WRONG_PASSWORD, "203.0.113.99"));

    expect(rejected.status).toBe(429);
    expect(rejected.headers.get("X-RateLimit-Limit")).toBe(String(USERNAME_LIMIT));
  });

  it("does not block a different IP while one IP is rate limited", async () => {
    for (let i = 0; i < IP_LIMIT; i++) {
      await loginHandler(loginRequest(WRONG_PASSWORD, CLIENT_IP, `nonexistent-${i}`));
    }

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
