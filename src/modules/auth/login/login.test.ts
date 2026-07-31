import { describe, it, expect, beforeEach, afterEach, mock, afterAll } from "bun:test";
import { NextRequest } from "next/server";
import { generateKeyPair, exportPKCS8, exportSPKI } from "jose";

// ── env setup (before any @/lib/config or @/lib/jwt load) ──────────────
const originalEnv = { ...Bun.env };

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

// ── mock db/client ─────────────────────────────────────────────────────
const VALID_PASSWORD_HASH = await Bun.password.hash("Admin123!", {
  algorithm: "bcrypt",
  cost: 4,
});

const ACTIVE_USER = {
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
  const visited = new Set();
  let usernameVal: string | null = null;

  function walk(current: unknown): void {
    if (!current || typeof current !== "object") return;
    if (visited.has(current)) return;
    visited.add(current);

    const obj = current as Record<string, unknown>;
    const chunks = obj.queryChunks;
    if (Array.isArray(chunks)) {
      let hasUsernameColumn = false;
      let paramValue: string | null = null;
      for (const chunk of chunks) {
        if (chunk && typeof chunk === "object") {
          const chunkObj = chunk as Record<string, unknown>;
          if (chunkObj.name === "username" && chunkObj.table) {
            hasUsernameColumn = true;
          }
          if (
            "value" in chunkObj &&
            (typeof chunkObj.value === "string" || typeof chunkObj.value === "number")
          ) {
            paramValue = chunkObj.value as string;
          }
        }
      }
      if (hasUsernameColumn && paramValue !== null) {
        usernameVal = paramValue;
        return;
      }

      for (const chunk of chunks) {
        walk(chunk);
      }
    }
  }

  walk(cond);
  return usernameVal;
}

const mockSelect = mock(() => ({
  from: mock(() => ({
    where: mock((cond: unknown) => ({
      limit: mock(() => {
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

const mockRedisSend = mock((_command: string, _args: string[]) => Promise.resolve<unknown[]>([]));
mock.module("@/lib/redis", () => ({
  redis: {
    send: mockRedisSend,
  },
}));

// Reset the JWT key cache so our test keypair is used.
const { resetJwtKeyCache } = await import("@/lib/jwt");
resetJwtKeyCache();

const { loginService } = await import("./login.service");
const { loginHandler } = await import("./login.handler");
const { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } = await import("@terral/shared");

afterAll(() => {
  for (const key of Object.keys(Bun.env)) {
    if (!(key in originalEnv)) delete Bun.env[key];
  }
});

// ── helper ──────────────────────────────────────────────────────────────
function resetMockToReturn(user: unknown): void {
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

function resetMockToEmpty(): void {
  mockSelect.mockReturnValue({
    from: mock(() => ({
      where: mock(() => ({
        limit: mock(() => Promise.resolve([])),
      })),
    })),
  });
}

function setCookieHeader(response: Response): string {
  return response.headers.get("set-cookie") ?? "";
}

// ── tests ───────────────────────────────────────────────────────────────
describe("loginService", () => {
  beforeEach(() => {
    globalThis.__useLoginMocks = true;
    mockSelect.mockClear();
    mockRedisSend.mockClear();
    resetMockToReturn(ACTIVE_USER);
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
    // The repository filters by is_active = true, so an inactive user
    // returns an empty result set — same path as a non-existent user.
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
    await expect(
      loginService({ username: "admin1", password: "Admin123!" }), // "admin1" instead of "Admin1"
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "Username atau Password Anda Salah",
      status: 401,
    });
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
