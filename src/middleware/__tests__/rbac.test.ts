import { describe, it, expect, mock, afterAll } from "bun:test";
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
Bun.env.HEALTH_ACCESS_KEY = "dev-health-access-key";
Bun.env.DOCS_ACCESS_KEY = "dev-docs-access-key";

mock.module("@/db/client", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([{ id: "some-user-id", isActive: true }]),
        }),
      }),
    }),
  },
}));

mock.module("@/lib/redis", () => ({
  redis: {
    get: () => Promise.resolve<string | null>(null),
  },
}));

const { withRbac, withHealthAuth, withAccessKeyAuth } = await import("@/middleware/rbac");
const { signAccessToken, resetJwtKeyCache } = await import("@/lib/jwt");
const { jsonOk } = await import("@/lib/http");
const { config } = await import("@/lib/config");

resetJwtKeyCache();

afterAll(() => {
  for (const key of Object.keys(Bun.env)) {
    if (!(key in originalEnv)) delete Bun.env[key];
  }
});

function makeReq(token: string | null): Request {
  return token === null
    ? new Request("https://example.test/api/v1/work-orders")
    : new Request("https://example.test/api/v1/work-orders", {
        headers: { authorization: `Bearer ${token}` },
      });
}

describe("withRbac", () => {
  it("calls the wrapped handler with the authenticated user when the role matches", async () => {
    const innerHandler = mock(async (_req: Request, user: { id: string; role: string }) =>
      jsonOk({ ok: true, caller: user.id }),
    );
    const route = withRbac(["fieldman_1", "super_admin"], innerHandler);

    const token = await signAccessToken({
      userId: "user-allowed",
      role: "fieldman_1",
      jti: "jti-allowed",
    });

    const res = await route(
      makeReq(token) as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ success: true, data: { ok: true, caller: "user-allowed" } });
    expect(innerHandler).toHaveBeenCalledTimes(1);
  });

  it("returns 401 UNAUTHORIZED when no token is presented", async () => {
    const innerHandler = mock(async () => jsonOk({ ok: true }));
    const route = withRbac(["super_admin"], innerHandler);
    const res = await route(
      makeReq(null) as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("UNAUTHORIZED");
    expect(innerHandler).not.toHaveBeenCalled();
  });

  it("returns 401 UNAUTHORIZED when the token is bad", async () => {
    const innerHandler = mock(async () => jsonOk({ ok: true }));
    const route = withRbac(["super_admin"], innerHandler);
    const res = await route(
      makeReq("garbage.token.value") as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
    expect(innerHandler).not.toHaveBeenCalled();
  });

  it("returns 403 FORBIDDEN when the role is not in the allow-list", async () => {
    const innerHandler = mock(async () => jsonOk({ ok: true }));
    const route = withRbac(["super_admin"], innerHandler);

    const token = await signAccessToken({
      userId: "user-forbidden",
      role: "fieldman_1",
      jti: "jti-forbidden",
    });

    const res = await route(
      makeReq(token) as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error.code).toBe("FORBIDDEN");
    expect(innerHandler).not.toHaveBeenCalled();
  });

  it("maps a thrown domain error from the inner handler to the API envelope", async () => {
    const { NotFoundError } = await import("@/lib/errors");
    const innerHandler = mock(async () => {
      throw new NotFoundError("Resource hilang");
    });
    const route = withRbac(["super_admin"], innerHandler);

    const token = await signAccessToken({
      userId: "user-throws",
      role: "super_admin",
      jti: "jti-throws",
    });

    const res = await route(
      makeReq(token) as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
    expect(body.error.message).toBe("Resource hilang");
  });
});

describe("withHealthAuth", () => {
  it("allows access with valid X-Health-Access-Key header without user token", async () => {
    const innerHandler = mock(async () => jsonOk({ health: "ok" }));
    const route = withHealthAuth(innerHandler);

    const req = new Request("https://example.test/api/v1/health", {
      headers: { "x-health-access-key": config.HEALTH_ACCESS_KEY },
    });

    const res = await route(
      req as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );

    expect(res.status).toBe(200);
    expect(innerHandler).toHaveBeenCalledTimes(1);
  });

  it("allows access with valid access_key query param without user token", async () => {
    const innerHandler = mock(async () => jsonOk({ health: "ok" }));
    const route = withHealthAuth(innerHandler);

    const req = new Request(
      `https://example.test/api/v1/health?access_key=${config.HEALTH_ACCESS_KEY}`,
    );

    const res = await route(
      req as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );

    expect(res.status).toBe(200);
    expect(innerHandler).toHaveBeenCalledTimes(1);
  });

  it("allows access for super_admin user with JWT when access key is missing", async () => {
    const innerHandler = mock(async () => jsonOk({ health: "ok" }));
    const route = withHealthAuth(innerHandler);

    const token = await signAccessToken({
      userId: "superadmin-id",
      role: "super_admin",
      jti: "jti-admin",
    });

    const req = new Request("https://example.test/api/v1/health", {
      headers: { authorization: `Bearer ${token}` },
    });

    const res = await route(
      req as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );

    expect(res.status).toBe(200);
    expect(innerHandler).toHaveBeenCalledTimes(1);
  });

  it("returns 403 FORBIDDEN for non-super_admin user when access key is missing", async () => {
    const innerHandler = mock(async () => jsonOk({ health: "ok" }));
    const route = withHealthAuth(innerHandler);

    const token = await signAccessToken({
      userId: "fieldman-id",
      role: "fieldman_1",
      jti: "jti-fieldman",
    });

    const req = new Request("https://example.test/api/v1/health", {
      headers: { authorization: `Bearer ${token}` },
    });

    const res = await route(
      req as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );

    expect(res.status).toBe(403);
    expect(innerHandler).not.toHaveBeenCalled();
  });

  it("returns 401 UNAUTHORIZED when access key is invalid and no JWT is provided", async () => {
    const innerHandler = mock(async () => jsonOk({ health: "ok" }));
    const route = withHealthAuth(innerHandler);

    const req = new Request("https://example.test/api/v1/health", {
      headers: { "x-health-access-key": "invalid-key" },
    });

    const res = await route(
      req as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );

    expect(res.status).toBe(401);
    expect(innerHandler).not.toHaveBeenCalled();
  });
});

describe("withAccessKeyAuth", () => {
  it("allows access with valid X-Docs-Access-Key header", async () => {
    const innerHandler = mock(async () => jsonOk({ docs: "ok" }));
    const route = withAccessKeyAuth(innerHandler);

    const req = new Request("https://example.test/api/v1/docs", {
      headers: { "x-docs-access-key": config.DOCS_ACCESS_KEY },
    });

    const res = await route(
      req as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );

    expect(res.status).toBe(200);
    expect(innerHandler).toHaveBeenCalledTimes(1);
  });

  it("allows access with valid access_key query param", async () => {
    const innerHandler = mock(async () => jsonOk({ docs: "ok" }));
    const route = withAccessKeyAuth(innerHandler);

    const req = new Request(
      `https://example.test/api/v1/docs?access_key=${config.DOCS_ACCESS_KEY}`,
    );

    const res = await route(
      req as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );

    expect(res.status).toBe(200);
    expect(innerHandler).toHaveBeenCalledTimes(1);
  });

  it("returns 403 FORBIDDEN when access key is missing or invalid", async () => {
    const innerHandler = mock(async () => jsonOk({ docs: "ok" }));
    const route = withAccessKeyAuth(innerHandler);

    const req = new Request("https://example.test/api/v1/docs", {
      headers: { "x-docs-access-key": "wrong-key" },
    });

    const res = await route(
      req as unknown as Parameters<typeof route>[0],
      {} as Parameters<typeof route>[1],
    );

    expect(res.status).toBe(403);
    expect(innerHandler).not.toHaveBeenCalled();
  });
});
