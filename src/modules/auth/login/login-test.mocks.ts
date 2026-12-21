import { mock } from "bun:test";
import { NextRequest } from "next/server";
import { generateKeyPair, exportPKCS8, exportSPKI } from "jose";
import { redisMock, resetRedisMock } from "@/test-utils/redis-mock";

// ── env setup (before any @/lib/config or @/lib/jwt load) ──────────────
export const originalEnv = { ...Bun.env };

const { privateKey, publicKey } = await generateKeyPair("RS256", { extractable: true });
const pkcs8Pem = await exportPKCS8(privateKey);
const spkiPem = await exportSPKI(publicKey);

Bun.env.APP_ENV = "dev";
Bun.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
Bun.env.REDIS_URL = "redis://localhost:6379/0";
Bun.env.JWT_PRIVATE_KEY = Buffer.from(pkcs8Pem, "utf8").toString("base64");
Bun.env.JWT_PUBLIC_KEY = Buffer.from(spkiPem, "utf8").toString("base64");
Bun.env.JWT_ACCESS_EXPIRY = "60m";
Bun.env.JWT_REFRESH_EXPIRY = "7d";
Bun.env.QR_HMAC_SECRET = "x".repeat(32);
Bun.env.S3_BUCKET = "terral-test";
Bun.env.S3_BUCKET_PREFIX = "dev/";
Bun.env.S3_REGION = "ap-southeast-1";
Bun.env.S3_ACCESS_KEY = "AKIAxxxxx";
Bun.env.S3_SECRET_KEY = "secret";
Bun.env.RATE_LIMIT_LOGIN_IP_PER_15M = "30";
Bun.env.RATE_LIMIT_LOGIN_USERNAME_PER_15M = "5";

// ── mock db/client ─────────────────────────────────────────────────────
export const VALID_PASSWORD_HASH = await Bun.password.hash("Admin123!", {
  algorithm: "bcrypt",
  cost: 4,
});

export const ACTIVE_USER = {
  id: "11111111-1111-1111-1111-111111111111",
  name: "Super Admin 1",
  username: "Admin1",
  passwordHash: VALID_PASSWORD_HASH,
  role: "super_admin",
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function getUsernameFromWhere(cond: unknown): string | null {
  if (!cond || typeof cond !== "object") return null;
  const chunks = (cond as { queryChunks?: unknown[] }).queryChunks;
  if (!Array.isArray(chunks)) return null;
  for (const chunk of chunks) {
    if (chunk && typeof chunk === "object") {
      const c = chunk as Record<string, unknown>;
      if ("value" in c && (typeof c.value === "string" || typeof c.value === "number")) {
        return String(c.value);
      }
      const nested = getUsernameFromWhere(chunk);
      if (nested !== null) return nested;
    }
  }
  return null;
}

export const mockSelect = mock(() => ({
  from: mock(() => ({
    where: mock((cond: unknown) => ({
      limit: mock((): Promise<unknown[]> => {
        const usernameParam = getUsernameFromWhere(cond);
        if (usernameParam !== null && usernameParam !== ACTIVE_USER.username) {
          return Promise.resolve([]);
        }
        return Promise.resolve([ACTIVE_USER]);
      }),
    })),
  })),
}));

declare global {
  var __useLoginMocks: boolean | undefined;
}

globalThis.__useLoginMocks = true;

mock.module("@/db/client", () => {
  return {
    get db() {
      if (!globalThis.__useLoginMocks) {
        const original = require("../../../db/client?original");
        return original.db;
      }
      return {
        select: mockSelect,
      };
    },
    get sql() {
      const original = require("../../../db/client?original");
      return original.sql;
    },
    get schema() {
      const original = require("../../../db/client?original");
      return original.schema;
    },
  };
});

export const mockRedisState = {
  jtis: [] as string[],
  blacklistedJtis: {} as Record<string, string>,
  callOrder: [] as string[],
  rateCounters: new Map<string, number>(),
  rateExpiries: new Map<string, number>(),
  rateIncrFails: false,
};

export const mockRedisSend = redisMock.send;
export const mockRedisSmembers = redisMock.smembers;
export const mockRedisSet = redisMock.set;
export const mockRedisDel = redisMock.del;
export const mockRedisIncr = redisMock.incr;
export const mockRedisExpire = redisMock.expire;
export const mockRedisTtl = redisMock.ttl;
export const mockRedisDecr = redisMock.decr;

// Applies this suite's stateful behavior on top of the shared Redis spies.
// Must be re-run after resetRedisMock(), which restores generic defaults.
function applyLoginRedisMocks(): void {
  mockRedisSend.mockImplementation((_command: string, _args: string[]) => {
    mockRedisState.callOrder.push("send");
    return Promise.resolve<unknown[]>([]);
  });
  mockRedisSmembers.mockImplementation((_key: string) => {
    mockRedisState.callOrder.push("smembers");
    return Promise.resolve(mockRedisState.jtis);
  });
  mockRedisSet.mockImplementation((key: string, val: string, ..._options: unknown[]) => {
    mockRedisState.callOrder.push("set");
    mockRedisState.blacklistedJtis[key] = val;
    return Promise.resolve("OK");
  });
  mockRedisDel.mockImplementation((_key: string) => {
    mockRedisState.callOrder.push("del");
    return Promise.resolve(1);
  });
  // Fixed-window counter for the login rate limiter. INCR counts per key and
  // EXPIRE records the window length, which TTL reports back. Windows never
  // tick down here.
  mockRedisIncr.mockImplementation((key: string) => {
    if (mockRedisState.rateIncrFails) {
      return Promise.reject(new Error("redis unavailable"));
    }
    const count = (mockRedisState.rateCounters.get(key) ?? 0) + 1;
    mockRedisState.rateCounters.set(key, count);
    return Promise.resolve(count);
  });
  mockRedisExpire.mockImplementation((key: string, seconds: number) => {
    mockRedisState.rateExpiries.set(key, seconds);
    return Promise.resolve(1);
  });
  mockRedisTtl.mockImplementation((key: string) =>
    Promise.resolve(mockRedisState.rateExpiries.get(key) ?? -1),
  );
  mockRedisDecr.mockImplementation((key: string) => {
    const count = (mockRedisState.rateCounters.get(key) ?? 0) - 1;
    mockRedisState.rateCounters.set(key, count);
    return Promise.resolve(count);
  });
}

applyLoginRedisMocks();

export function resetMockToReturn(user: unknown): void {
  mockSelect.mockReturnValue({
    from: mock(() => ({
      where: mock((cond: unknown) => ({
        limit: mock(() => {
          const usernameParam = getUsernameFromWhere(cond);
          if (
            usernameParam !== null &&
            user &&
            typeof user === "object" &&
            "username" in user &&
            usernameParam !== user.username
          ) {
            return Promise.resolve([]);
          }
          return Promise.resolve(user !== undefined ? [user] : []);
        }),
      })),
    })),
  });
}

export function resetMockToEmpty(): void {
  mockSelect.mockReturnValue({
    from: mock(() => ({
      where: mock(() => ({
        limit: mock(() => Promise.resolve([])),
      })),
    })),
  });
}

export function setCookieHeader(response: Response): string {
  return response.headers.get("set-cookie") ?? "";
}

export function resetLoginMockState(): void {
  globalThis.__useLoginMocks = true;
  mockRedisState.jtis = ["stale-jti-1", "stale-jti-2"];
  mockRedisState.blacklistedJtis = {};
  mockRedisState.callOrder = [];
  mockRedisState.rateCounters.clear();
  mockRedisState.rateExpiries.clear();
  mockRedisState.rateIncrFails = false;
  mockSelect.mockClear();
  resetRedisMock();
  applyLoginRedisMocks();
  resetMockToReturn(ACTIVE_USER);
}

// Removes the env keys this file added. Each login test file calls it in afterAll,
// so the files that run after it do not inherit the test key pair.
export function restoreLoginEnv(): void {
  for (const key of Object.keys(Bun.env)) {
    if (!(key in originalEnv)) delete Bun.env[key];
    else Bun.env[key] = originalEnv[key];
  }
}

// A login POST for the active test user. The optional client IP travels in
// X-Forwarded-For, which is how the handler reads it.
export function loginRequest(
  password: string,
  clientIp?: string,
  username: string = ACTIVE_USER.username,
): NextRequest {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (clientIp !== undefined) headers["x-forwarded-for"] = clientIp;
  return new NextRequest("https://example.test/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
    headers,
  });
}
