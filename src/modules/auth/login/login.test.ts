import { describe, it, expect, beforeEach, afterEach, afterAll } from "bun:test";
import { NextRequest } from "next/server";
import { decodeJwt } from "jose";
import {
  ACTIVE_USER,
  loginRequest,
  mockRedisState,
  mockRedisSend,
  mockRedisSmembers,
  mockRedisSet,
  mockRedisDel,
  resetLoginMockState,
  resetMockToEmpty,
  resetMockToReturn,
  restoreLoginEnv,
  setCookieHeader,
} from "./login-test.mocks";

// Reset the JWT key cache so our test keypair is used.
const { resetJwtKeyCache } = await import("@/lib/jwt");
resetJwtKeyCache();

const { loginService } = await import("./login.service");
const { loginHandler } = await import("./login.handler");
const { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } = await import("@terral/shared");
const { LOGIN_RATE_LIMIT_WINDOW_SECONDS } = await import("@/lib/rate-limit");

const CLIENT_IP = "203.0.113.10";
const LOGIN_ATTEMPT_LIMIT = 10;
const CORRECT_PASSWORD = "Admin123!";
const WRONG_PASSWORD = "wrong-password";

afterAll(() => {
  restoreLoginEnv();
});

describe("loginService", () => {
  beforeEach(() => {
    resetLoginMockState();
  });

  afterEach(() => {
    globalThis.__useLoginMocks = false;
  });

  it("returns access_token, refresh_token, and user on valid credentials", async () => {
    const result = await loginService({ username: "Admin1", password: "Admin123!" });

    expect(result.access_token).toBeString();
    expect(result.access_token.split(".")).toHaveLength(3);
    expect(result.refresh_token).toBeString();
    expect(result.refresh_token.split(".")).toHaveLength(3);
    expect(result.expires_in).toBe(3600);
    expect(result.user).toEqual({
      id: ACTIVE_USER.id,
      name: "Super Admin 1",
      username: "Admin1",
      role: "super_admin",
    });

    expect(mockRedisSend).toHaveBeenCalled();
    const calls = mockRedisSend.mock.calls;
    const firstCall = calls[0];
    expect(firstCall).toBeDefined();
    if (firstCall) {
      expect(firstCall[0]).toBe("EVAL");
      expect(firstCall[1][2]).toBe(`auth:user:${ACTIVE_USER.id}:jtis`);
    }
  });

  it("triggers invalidateUserSessions for user on login with reason 'revoked' before saving new session", async () => {
    mockRedisState.jtis = ["stale-jti-1", "stale-jti-2"];

    await loginService({ username: "Admin1", password: "Admin123!" });

    // Verify invalidateUserSessions was called with reason "revoked"
    expect(mockRedisSmembers).toHaveBeenCalledWith(`auth:user:${ACTIVE_USER.id}:jtis`);
    expect(mockRedisSet).toHaveBeenCalledWith(
      "auth:blacklist:stale-jti-1",
      "revoked",
      "EX",
      7 * 24 * 3600,
    );
    expect(mockRedisSet).toHaveBeenCalledWith(
      "auth:blacklist:stale-jti-2",
      "revoked",
      "EX",
      7 * 24 * 3600,
    );
    expect(mockRedisDel).toHaveBeenCalledWith(`auth:user:${ACTIVE_USER.id}:jtis`);

    // Verify order: invalidation operations precede sadd EVAL block
    const sendIdx = mockRedisState.callOrder.indexOf("send");
    const smembersIdx = mockRedisState.callOrder.indexOf("smembers");
    const delIdx = mockRedisState.callOrder.indexOf("del");

    expect(smembersIdx).toBeGreaterThanOrEqual(0);
    expect(delIdx).toBeGreaterThanOrEqual(0);
    expect(sendIdx).toBeGreaterThan(delIdx);
  });

  it("ensures the newly returned access token is NOT in the blacklist", async () => {
    mockRedisState.jtis = ["stale-jti-1", "stale-jti-2"];

    const result = await loginService({ username: "Admin1", password: "Admin123!" });

    const claims = decodeJwt(result.access_token);
    expect(claims.jti).toBeDefined();

    // The new access token JTI must NOT be blacklisted
    expect(mockRedisState.blacklistedJtis[`auth:blacklist:${claims.jti}`]).toBeUndefined();

    // The stale JTIs must be blacklisted with "revoked"
    expect(mockRedisState.blacklistedJtis["auth:blacklist:stale-jti-1"]).toBe("revoked");
    expect(mockRedisState.blacklistedJtis["auth:blacklist:stale-jti-2"]).toBe("revoked");
  });

  it("throws UnauthorizedError for non-existent username", async () => {
    resetMockToEmpty();

    await expect(
      loginService({ username: "NoSuchUser", password: "anything" }),
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "Username atau Password Anda Salah",
      status: 401,
    });
  });

  it("throws UnauthorizedError for wrong password", async () => {
    await expect(
      loginService({ username: "Admin1", password: "WrongPassword" }),
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "Username atau Password Anda Salah",
      status: 401,
    });
  });

  it("throws UnauthorizedError for inactive user (query returns empty)", async () => {
    resetMockToEmpty();

    await expect(
      loginService({ username: "InactiveUser", password: "Admin123!" }),
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "Username atau Password Anda Salah",
      status: 401,
    });
  });

  it("throws the same error message for wrong username (anti-enumeration)", async () => {
    resetMockToEmpty();
    await expect(loginService({ username: "wrong", password: "wrong" })).rejects.toMatchObject({
      message: "Username atau Password Anda Salah",
    });
  });

  it("throws the same error message for wrong password (anti-enumeration)", async () => {
    resetMockToReturn(ACTIVE_USER);
    await expect(loginService({ username: "Admin1", password: "wrong" })).rejects.toMatchObject({
      message: "Username atau Password Anda Salah",
    });
  });

  it("throws UnauthorizedError for case-mismatched username (login is case-sensitive)", async () => {
    await expect(loginService({ username: "admin1", password: "Admin123!" })).rejects.toMatchObject(
      {
        code: "UNAUTHORIZED",
        message: "Username atau Password Anda Salah",
        status: 401,
      },
    );
  });

  it("sets access and refresh cookies on valid credentials", async () => {
    const req = new NextRequest("https://example.test/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: "Admin1", password: "Admin123!" }),
      headers: { "content-type": "application/json" },
    });

    const response = await loginHandler(req);
    const setCookie = setCookieHeader(response);

    expect(setCookie).toContain(`${ACCESS_COOKIE_NAME}=`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Strict");
    expect(setCookie).toContain("Max-Age=3600");
    expect(setCookie).toContain("Path=/api/v1");
    expect(setCookie).toContain(`${REFRESH_COOKIE_NAME}=`);
    expect(setCookie).toContain("Max-Age=604800");
    expect(setCookie).toContain("Path=/api/v1/auth");
  });
});

describe("loginHandler rate limiting", () => {
  beforeEach(() => {
    resetLoginMockState();
  });

  afterEach(() => {
    globalThis.__useLoginMocks = false;
  });

  it("rejects the 11th attempt from one IP with 429 RATE_LIMITED and the quota headers", async () => {
    for (let attempt = 0; attempt < LOGIN_ATTEMPT_LIMIT; attempt++) {
      const passed = await loginHandler(loginRequest(CORRECT_PASSWORD, CLIENT_IP));
      expect(passed.status).toBe(200);
    }

    const rejected = await loginHandler(loginRequest(CORRECT_PASSWORD, CLIENT_IP));

    expect(rejected.status).toBe(429);
    await expect(rejected.json()).resolves.toMatchObject({ error: { code: "RATE_LIMITED" } });
    expect(rejected.headers.get("X-RateLimit-Limit")).toBe(String(LOGIN_ATTEMPT_LIMIT));
    expect(rejected.headers.get("X-RateLimit-Remaining")).toBe("0");
    expect(rejected.headers.get("Retry-After")).toBe(String(LOGIN_RATE_LIMIT_WINDOW_SECONDS));
  });

  it("counts failed logins, so wrong-password attempts use up the quota to a 429", async () => {
    for (let attempt = 1; attempt <= LOGIN_ATTEMPT_LIMIT; attempt++) {
      const failed = await loginHandler(loginRequest(WRONG_PASSWORD, CLIENT_IP));

      expect(failed.status).toBe(401);
      expect(failed.headers.get("X-RateLimit-Remaining")).toBe(
        String(LOGIN_ATTEMPT_LIMIT - attempt),
      );
    }

    const rejected = await loginHandler(loginRequest(WRONG_PASSWORD, CLIENT_IP));

    expect(rejected.status).toBe(429);
    expect(rejected.headers.get("Retry-After")).toBe(String(LOGIN_RATE_LIMIT_WINDOW_SECONDS));
  });
});
