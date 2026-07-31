import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NextRequest } from "next/server";
import { signRefreshToken } from "@/lib/jwt";
import { generateKeyPair, exportPKCS8, exportSPKI } from "jose";
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from "@terral/shared";

// ── env setup (before @/lib/config load) ──────────────────────────────────
const { privateKey, publicKey } = await generateKeyPair("RS256", { extractable: true });
const pkcs8Pem = await exportPKCS8(privateKey);
const spkiPem = await exportSPKI(publicKey);

Bun.env.JWT_PRIVATE_KEY = Buffer.from(pkcs8Pem, "utf8").toString("base64");
Bun.env.JWT_PUBLIC_KEY = Buffer.from(spkiPem, "utf8").toString("base64");
Bun.env.JWT_REFRESH_EXPIRY = "7d";
Bun.env.REDIS_URL = "redis://localhost:6379/0";

// ── mocks ──────────────────────────────────────────────────────────────────
const mockRedisSet = mock(() => Promise.resolve("OK"));
const mockValues = mock(() => Promise.resolve());
const mockInsert = mock(() => ({
  values: mockValues,
}));

mock.module("@/lib/redis", () => ({
  redis: {
    set: mockRedisSet,
    srem: () => Promise.resolve(1),
  },
}));

mock.module("@/db/client", () => {
  return {
    db: {
      transaction: mock((cb: (tx: unknown) => Promise<unknown>) => {
        return cb({ insert: mockInsert });
      }),
    },
  };
});

// Dynamic imports to ensure mocks are registered first
const { logoutService } = await import("./logout.service");
const { logoutHandler } = await import("./logout.handler");
const { db } = await import("@/db/client");
const { auditService } = await import("@/modules/audit/audit.service");

describe("logoutService", () => {
  const actorId = "user-1";
  const ipAddress = "127.0.0.1";

  beforeEach(() => {
    mockRedisSet.mockClear();
    mockInsert.mockClear();
    mockValues.mockClear();
    db.transaction = mock((cb: (tx: unknown) => Promise<unknown>) => {
      return cb({ insert: mockInsert });
    }) as unknown as typeof db.transaction;
    auditService.log = mock(
      async (
        tx: { insert: (arg: unknown) => { values: (arg: unknown) => Promise<unknown> } },
        input: unknown,
      ) => {
        await tx.insert(null).values(input);
      },
    ) as unknown as typeof auditService.log;
  });

  it("blacklists the refresh token jti in redis if present and audits", async () => {
    const jti = "test-refresh-jti";
    const refreshToken = await signRefreshToken({ userId: actorId, jti });

    const result = await logoutService({ refreshToken, actorId, ipAddress });

    expect(result.message).toBe("Berhasil keluar dari sistem");
    expect(mockRedisSet).toHaveBeenCalled();
    expect(mockInsert).toHaveBeenCalled();

    // Verify audit log values
    const insertMock = mockInsert.mock;
    const firstResult = insertMock.results[0];
    if (!firstResult) throw new Error("mockInsert.results[0] is undefined");

    const valuesMock = (
      firstResult.value as unknown as { values: { mock: { calls: unknown[][] } } }
    ).values.mock;
    const firstCall = valuesMock.calls[0];
    if (!firstCall) throw new Error("valuesMock.calls[0] is undefined");

    const auditArgs = firstCall[0] as { action: string; beforeState: { jti: string } };

    expect(auditArgs.action).toBe("logout");
    expect(auditArgs.beforeState).toEqual({ jti });
  });

  it("succeeds even if refresh token is missing", async () => {
    const result = await logoutService({ refreshToken: null, actorId, ipAddress });

    expect(result.message).toBe("Berhasil keluar dari sistem");
    expect(mockRedisSet.mock.calls.length).toBe(0);
    expect(mockInsert).toHaveBeenCalled();

    const firstResult = mockInsert.mock.results[0];
    if (!firstResult) throw new Error("mockInsert.results[0] is undefined");

    const valuesMock = (
      firstResult.value as unknown as { values: { mock: { calls: unknown[][] } } }
    ).values.mock;
    const firstCall = valuesMock.calls[0];
    if (!firstCall) throw new Error("valuesMock.calls[0] is undefined");

    const auditArgs = firstCall[0] as { beforeState: unknown };
    expect(auditArgs.beforeState).toBeNull();
  });

  it("succeeds even if refresh token is invalid/expired", async () => {
    const result = await logoutService({ refreshToken: "invalid-token", actorId, ipAddress });

    expect(result.message).toBe("Berhasil keluar dari sistem");
    expect(mockRedisSet.mock.calls.length).toBe(0);
    expect(mockInsert).toHaveBeenCalled();
  });

  it("clears access and refresh cookies", async () => {
    const req = new NextRequest("https://example.test/api/v1/auth/logout", {
      method: "POST",
      headers: { cookie: `${REFRESH_COOKIE_NAME}=invalid-token` },
    });

    const response = await logoutHandler(req, {
      id: actorId,
      role: "super_admin",
      jti: "access-jti",
    });
    const setCookie = response.headers.get("set-cookie") ?? "";

    expect(setCookie).toContain(`${ACCESS_COOKIE_NAME}=;`);
    expect(setCookie).toContain("Max-Age=0");
    expect(setCookie).toContain("Path=/api/v1");
    expect(setCookie).toContain(`${REFRESH_COOKIE_NAME}=;`);
    expect(setCookie).toContain("Path=/api/v1/auth");
  });
});
