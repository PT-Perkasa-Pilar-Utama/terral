import { describe, it, expect, afterAll, mock, beforeEach } from "bun:test";
import { generateKeyPair, exportPKCS8, exportSPKI } from "jose";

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

let mockActiveUser: Record<string, unknown> | null = { id: "some-id", isActive: true };

const mockRedisGet = mock((_key: string) => Promise.resolve<string | null>(null));
mock.module("@/lib/redis", () => ({
  redis: {
    get: mockRedisGet,
  },
}));

const mockFindFirst = mock(() =>
  Promise.resolve(mockActiveUser ? [{ id: "some-id", isActive: true }] : []),
);
mock.module("@/db/client", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: mockFindFirst,
        }),
      }),
    }),
  },
}));

const { bearerTokenFromRequest, accessTokenFromCookie, authenticate } =
  await import("@/middleware/auth");
const { signAccessToken, resetJwtKeyCache } = await import("@/lib/jwt");
const { UnauthorizedError, SessionRevokedError } = await import("@/lib/errors");
const { ACCESS_COOKIE_NAME } = await import("@terral/shared");

resetJwtKeyCache();

afterAll(() => {
  for (const key of Object.keys(Bun.env)) {
    if (!(key in originalEnv)) delete Bun.env[key];
  }
});

describe("bearerTokenFromRequest", () => {
  it("returns the token when the header is well-formed", () => {
    const req = new Request("https://example.test", {
      headers: { authorization: "Bearer abc.def.ghi" },
    });
    expect(bearerTokenFromRequest(req)).toBe("abc.def.ghi");
  });

  it("is case-insensitive on the scheme", () => {
    const req = new Request("https://example.test", {
      headers: { authorization: "bearer abc.def.ghi" },
    });
    expect(bearerTokenFromRequest(req)).toBe("abc.def.ghi");
  });

  it("returns null when the header is missing", () => {
    const req = new Request("https://example.test");
    expect(bearerTokenFromRequest(req)).toBeNull();
  });

  it("returns null when the header is not a Bearer token", () => {
    const req = new Request("https://example.test", {
      headers: { authorization: "Basic dXNlcjpwYXNz" },
    });
    expect(bearerTokenFromRequest(req)).toBeNull();
  });
});

describe("accessTokenFromCookie", () => {
  it("returns the access token from the cookie header", () => {
    const req = new Request("https://example.test", {
      headers: { cookie: `other=value; ${ACCESS_COOKIE_NAME}=abc.def.ghi` },
    });
    expect(accessTokenFromCookie(req)).toBe("abc.def.ghi");
  });

  it("returns null when the access cookie is missing", () => {
    const req = new Request("https://example.test", {
      headers: { cookie: "other=value" },
    });
    expect(accessTokenFromCookie(req)).toBeNull();
  });
});

describe("authenticate", () => {
  beforeEach(() => {
    mockActiveUser = { id: "some-id", isActive: true };
    mockFindFirst.mockClear();
    mockRedisGet.mockClear();
  });

  it("throws UnauthorizedError when the user is deactivated/deleted", async () => {
    mockActiveUser = null;
    const token = await signAccessToken({
      userId: "user-7",
      role: "super_admin",
      jti: "jti-auth-7",
    });
    const req = new Request("https://example.test", {
      headers: { authorization: `Bearer ${token}` },
    });
    await expect(authenticate(req)).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("returns the AuthUser when the bearer token is valid", async () => {
    const token = await signAccessToken({
      userId: "user-7",
      role: "super_admin",
      jti: "jti-auth-7",
    });
    const req = new Request("https://example.test", {
      headers: { authorization: `Bearer ${token}` },
    });
    const user = await authenticate(req);
    expect(user.id).toBe("user-7");
    expect(user.role).toBe("super_admin");
    expect(user.jti).toBe("jti-auth-7");
  });

  it("returns the AuthUser when the access cookie token is valid", async () => {
    const token = await signAccessToken({
      userId: "user-cookie-7",
      role: "fieldman_1",
      jti: "jti-cookie-7",
    });
    const req = new Request("https://example.test", {
      headers: { cookie: `${ACCESS_COOKIE_NAME}=${token}` },
    });
    const user = await authenticate(req);
    expect(user.id).toBe("user-cookie-7");
    expect(user.role).toBe("fieldman_1");
    expect(user.jti).toBe("jti-cookie-7");
  });

  it("throws UnauthorizedError when no access token is present", async () => {
    const req = new Request("https://example.test");
    await expect(authenticate(req)).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("throws UnauthorizedError when the bearer token is malformed", async () => {
    const req = new Request("https://example.test", {
      headers: { authorization: "Bearer not.a.real.token" },
    });
    await expect(authenticate(req)).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("throws UnauthorizedError when the cookie token is malformed", async () => {
    const req = new Request("https://example.test", {
      headers: { cookie: `${ACCESS_COOKIE_NAME}=not.a.real.token` },
    });
    await expect(authenticate(req)).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("throws UnauthorizedError when the access token JTI is blacklisted with generic '1' in Redis", async () => {
    mockRedisGet.mockResolvedValueOnce("1"); // Blacklisted

    const token = await signAccessToken({
      userId: "user-7",
      role: "super_admin",
      jti: "jti-auth-7",
    });
    const req = new Request("https://example.test", {
      headers: { authorization: `Bearer ${token}` },
    });
    await expect(authenticate(req)).rejects.toBeInstanceOf(UnauthorizedError);
    expect(mockRedisGet).toHaveBeenCalledWith("auth:blacklist:jti-auth-7");
  });

  it("throws SessionRevokedError when the access token JTI is blacklisted with reason 'revoked' in Redis", async () => {
    mockRedisGet.mockResolvedValueOnce("revoked"); // Single-session kick

    const token = await signAccessToken({
      userId: "user-7",
      role: "super_admin",
      jti: "jti-auth-7",
    });
    const req = new Request("https://example.test", {
      headers: { authorization: `Bearer ${token}` },
    });
    await expect(authenticate(req)).rejects.toBeInstanceOf(SessionRevokedError);
    expect(mockRedisGet).toHaveBeenCalledWith("auth:blacklist:jti-auth-7");
  });
});
