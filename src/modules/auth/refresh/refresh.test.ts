import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NextRequest } from "next/server";
import { refreshHandler } from "./refresh.handler";
import { refreshService } from "./refresh.service";
import { signRefreshToken } from "@/lib/jwt";
import { generateKeyPair, exportPKCS8, exportSPKI } from "jose";
import { UnauthorizedError, SessionRevokedError } from "@/lib/errors";
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from "@terral/shared";

// ── env setup (before @/lib/config load) ──────────────────────────────────
const { privateKey, publicKey } = await generateKeyPair("RS256", { extractable: true });
const pkcs8Pem = await exportPKCS8(privateKey);
const spkiPem = await exportSPKI(publicKey);

Bun.env.JWT_PRIVATE_KEY = Buffer.from(pkcs8Pem, "utf8").toString("base64");
Bun.env.JWT_PUBLIC_KEY = Buffer.from(spkiPem, "utf8").toString("base64");
Bun.env.JWT_ACCESS_EXPIRY = "1h";
Bun.env.JWT_REFRESH_EXPIRY = "7d";
Bun.env.REDIS_URL = "redis://localhost:6379/0";

// ── mocks ──────────────────────────────────────────────────────────────────
const mockRedisGet = mock(() => Promise.resolve<string | null>(null));
const mockRedisSend = mock((_command: string, _args: string[]) => Promise.resolve<unknown[]>([]));
mock.module("@/lib/redis", () => ({
  redis: {
    get: mockRedisGet,
    send: mockRedisSend,
  },
}));

const mockSelect = mock(() => ({
  from: mock(() => ({
    where: mock(() => ({
      limit: mock(() => Promise.resolve([])),
    })),
  })),
}));

const mockValues = mock(() => Promise.resolve());

const mockInsert = mock(() => ({
  values: mockValues,
}));

const mockTransaction = mock((cb: (tx: unknown) => Promise<unknown>) => cb({ insert: mockInsert }));

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
    transaction: mockTransaction,
  },
}));

describe("refreshService", () => {
  const userId = "user-123";
  const jti = "refresh-jti-123";
  const ipAddress = "127.0.0.1";

  beforeEach(() => {
    mockRedisGet.mockClear();
    mockRedisSend.mockClear();
    mockSelect.mockClear();
    mockTransaction.mockClear();
    mockInsert.mockClear();
    mockValues.mockClear();

    mockTransaction.mockImplementation((cb: (tx: unknown) => Promise<unknown>) =>
      cb({ insert: mockInsert }),
    );
  });

  function resetMockToReturn(user: unknown): void {
    mockSelect.mockReturnValue({
      from: mock(() => ({
        where: mock(() => ({
          limit: mock(() => Promise.resolve(user !== undefined ? [user] : [])),
        })),
      })),
    });
  }

  it("returns a new access token for a valid, non-blacklisted refresh token", async () => {
    const refreshToken = await signRefreshToken({ userId, jti });
    mockRedisGet.mockResolvedValueOnce(null);
    resetMockToReturn({
      id: userId,
      username: "admin",
      name: "Admin",
      role: "super_admin",
      isActive: true,
    });

    const result = await refreshService({ refreshToken, ipAddress });

    expect(result.access_token).toBeDefined();
    expect(result.expires_in).toBe(3600);
    expect(mockRedisGet).toHaveBeenCalledWith(`auth:blacklist:${jti}`);

    expect(mockRedisSend).toHaveBeenCalled();
    const sendCalls = mockRedisSend.mock.calls;
    const firstCall = sendCalls[0];
    expect(firstCall).toBeDefined();
    if (firstCall) {
      expect(firstCall[0]).toBe("EVAL");
      expect(firstCall[1][2]).toBe(`auth:user:${userId}:jtis`);
    }
  });

  it("still returns a token when the audit log write fails", async () => {
    const refreshToken = await signRefreshToken({ userId, jti });
    mockRedisGet.mockResolvedValueOnce(null);
    resetMockToReturn({
      id: userId,
      username: "admin",
      name: "Admin",
      role: "super_admin",
      isActive: true,
    });

    mockTransaction.mockImplementationOnce(async () => {
      throw new Error("audit down");
    });

    const result = await refreshService({ refreshToken, ipAddress });

    expect(result.access_token).toBeDefined();
  });

  it("sets an access cookie for a valid refresh cookie", async () => {
    const refreshToken = await signRefreshToken({ userId, jti: "handler-refresh-jti" });
    mockRedisGet.mockResolvedValueOnce(null);
    resetMockToReturn({
      id: userId,
      username: "admin",
      name: "Admin",
      role: "super_admin",
      isActive: true,
    });

    const req = new NextRequest("https://example.test/api/v1/auth/refresh", {
      method: "POST",
      headers: { cookie: `${REFRESH_COOKIE_NAME}=${refreshToken}` },
    });

    const response = await refreshHandler(req);
    const setCookie = response.headers.get("set-cookie") ?? "";

    expect(setCookie).toContain(`${ACCESS_COOKIE_NAME}=`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Strict");
    expect(setCookie).toContain("Max-Age=3600");
    expect(setCookie).toContain("Path=/api/v1");
  });

  it("throws UnauthorizedError if refresh token is missing", async () => {
    await expect(refreshService({ refreshToken: null, ipAddress })).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("throws UnauthorizedError if refresh token is blacklisted with generic '1'", async () => {
    const refreshToken = await signRefreshToken({ userId, jti });
    mockRedisGet.mockResolvedValueOnce("1"); // Generic blacklisted (force logout, delete, etc.)

    await expect(refreshService({ refreshToken, ipAddress })).rejects.toThrow(UnauthorizedError);
  });

  it("throws SessionRevokedError if refresh token is blacklisted with reason 'revoked'", async () => {
    const refreshToken = await signRefreshToken({ userId, jti });
    mockRedisGet.mockResolvedValueOnce("revoked"); // Single-session kick

    await expect(refreshService({ refreshToken, ipAddress })).rejects.toThrow(SessionRevokedError);
  });

  it("returns HTTP 401 with SESSION_REVOKED error code from refreshHandler when session is revoked", async () => {
    const refreshToken = await signRefreshToken({ userId, jti });
    mockRedisGet.mockResolvedValueOnce("revoked");

    const req = new NextRequest("https://example.test/api/v1/auth/refresh", {
      method: "POST",
      headers: { cookie: `${REFRESH_COOKIE_NAME}=${refreshToken}` },
    });

    const response = await refreshHandler(req);
    expect(response.status).toBe(401);
    const body = (await response.json()) as {
      success: boolean;
      error: { code: string; message: string };
    };
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("SESSION_REVOKED");
    expect(body.error.message).toBe(
      "Sesi Anda telah berakhir karena akun telah login di perangkat lain",
    );
  });

  it("throws UnauthorizedError if user is no longer active", async () => {
    const refreshToken = await signRefreshToken({ userId, jti });
    mockRedisGet.mockResolvedValueOnce(null);
    mockSelect.mockReturnValue({
      from: mock(() => ({
        where: mock(() => ({
          limit: mock(() => Promise.resolve([])),
        })),
      })),
    });

    await expect(refreshService({ refreshToken, ipAddress })).rejects.toThrow(UnauthorizedError);
  });

  it("throws UnauthorizedError if token signature is invalid", async () => {
    await expect(refreshService({ refreshToken: "invalid.token.here", ipAddress })).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("supports multiple sequential refreshes on the same session without invalidation", async () => {
    const refreshToken = await signRefreshToken({ userId, jti });
    mockRedisGet.mockResolvedValue(null);
    resetMockToReturn({
      id: userId,
      username: "admin",
      name: "Admin",
      role: "super_admin",
      isActive: true,
    });

    const tokens: string[] = [];
    for (let i = 0; i < 5; i++) {
      const res = await refreshService({ refreshToken, ipAddress });
      expect(res.access_token).toBeDefined();
      tokens.push(res.access_token);
    }

    expect(tokens).toHaveLength(5);
    const uniqueTokens = new Set(tokens);
    expect(uniqueTokens.size).toBe(5);
  });
});
