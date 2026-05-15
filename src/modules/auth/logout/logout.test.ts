import { describe, it, expect, beforeEach, mock } from "bun:test";
import { logoutService } from "./logout.service";
import { signRefreshToken } from "@/lib/jwt";
import { generateKeyPair, exportPKCS8, exportSPKI } from "jose";
import type { AuditLogInput } from "@/modules/audit/audit.service";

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
const mockAuditLog = mock(() => Promise.resolve());

mock.module("@/lib/redis", () => ({
  redis: {
    set: mockRedisSet,
  },
}));

mock.module("@/modules/audit/audit.service", () => ({
  auditService: {
    log: mockAuditLog,
  },
}));

mock.module("@/db/client", () => ({
  db: {
    transaction: mock((cb: (tx: unknown) => Promise<unknown>) => cb({})),
  },
}));

describe("logoutService", () => {
  const actorId = "user-1";
  const ipAddress = "127.0.0.1";

  beforeEach(() => {
    mockRedisSet.mockClear();
    mockAuditLog.mockClear();
  });

  it("blacklists the refresh token jti in redis if present and audits", async () => {
    const jti = "test-refresh-jti";
    const refreshToken = await signRefreshToken({ userId: actorId, jti });

    const result = await logoutService({ refreshToken, actorId, ipAddress });

    expect(result.message).toBe("Berhasil keluar dari sistem");
    expect(mockRedisSet).toHaveBeenCalled();
    expect(mockAuditLog).toHaveBeenCalled();

    // Use unknown cast to avoid Bun's strict tuple length checks in tests
    const calls = mockAuditLog.mock.calls as unknown[][];
    expect(calls.length).toBeGreaterThan(0);
    const auditArgs = calls[0]![1] as AuditLogInput;
    expect(auditArgs.action).toBe("logout");
    expect(auditArgs.beforeState).toEqual({ jti });
  });

  it("succeeds even if refresh token is missing", async () => {
    const result = await logoutService({ refreshToken: null, actorId, ipAddress });

    expect(result.message).toBe("Berhasil keluar dari sistem");
    expect(mockRedisSet.mock.calls.length).toBe(0);
    expect(mockAuditLog).toHaveBeenCalled();
    const calls = mockAuditLog.mock.calls as unknown[][];
    const auditArgs = calls[calls.length - 1]![1] as AuditLogInput;
    expect(auditArgs.beforeState).toBeNull();
  });

  it("succeeds even if refresh token is invalid/expired", async () => {
    const result = await logoutService({ refreshToken: "invalid-token", actorId, ipAddress });

    expect(result.message).toBe("Berhasil keluar dari sistem");
    expect(mockRedisSet.mock.calls.length).toBe(0);
    expect(mockAuditLog).toHaveBeenCalled();
  });
});
