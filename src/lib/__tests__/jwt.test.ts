import { describe, it, expect, afterAll } from "bun:test";
import { generateKeyPair, exportPKCS8, exportSPKI } from "jose";

// Install an ephemeral RS256 keypair into the env BEFORE config/jwt load.
// jose's generateKeyPair is async; this top-level await runs before any
// `import("@/lib/jwt")` inside the test body.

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

const {
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  resetJwtKeyCache,
} = await import("@/lib/jwt");

resetJwtKeyCache();

afterAll(() => {
  // Best-effort env restore.
  for (const key of Object.keys(Bun.env)) {
    if (!(key in originalEnv)) delete Bun.env[key];
  }
});

describe("signAccessToken / verifyAccessToken", () => {
  it("round-trips sub, role, jti", async () => {
    const token = await signAccessToken({
      userId: "user-1",
      role: "fieldman_1",
      jti: "jti-access-1",
    });
    const claims = await verifyAccessToken(token);
    expect(claims.sub).toBe("user-1");
    expect(claims.role).toBe("fieldman_1");
    expect(claims.jti).toBe("jti-access-1");
    expect(claims.iss).toBe("terral");
    expect(claims.aud).toBe("terral-web");
    expect(claims.exp).toBeGreaterThan(claims.iat);
  });

  it("rejects a token with the wrong audience", async () => {
    const refresh = await signRefreshToken({ userId: "user-1", jti: "jti-refresh-1" });
    await expect(verifyAccessToken(refresh)).rejects.toThrow();
  });

  it("rejects a token with a bad signature", async () => {
    const token = await signAccessToken({
      userId: "user-2",
      role: "super_admin",
      jti: "jti-access-2",
    });
    // Tamper with the payload section so the signature no longer verifies.
    const parts = token.split(".");
    parts[1] = `${parts[1]}AA`;
    const bad = parts.join(".");
    await expect(verifyAccessToken(bad)).rejects.toThrow();
  });

  it("rejects an unknown role claim", async () => {
    // Mint a token with a role that is not in our enum by passing an invalid
    // value via a TypeScript escape hatch. parseAccessClaims must reject it.
    const token = await signAccessToken({
      userId: "user-3",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      role: "fieldman_99" as never,
      jti: "jti-bad-role",
    });
    await expect(verifyAccessToken(token)).rejects.toThrow(/role claim is not a known role/);
  });
});

describe("signRefreshToken / verifyRefreshToken", () => {
  it("round-trips sub and jti", async () => {
    const token = await signRefreshToken({ userId: "user-4", jti: "jti-refresh-4" });
    const claims = await verifyRefreshToken(token);
    expect(claims.sub).toBe("user-4");
    expect(claims.jti).toBe("jti-refresh-4");
    expect(claims.aud).toBe("terral-refresh");
  });

  it("rejects an access token at the refresh-verify path", async () => {
    const access = await signAccessToken({
      userId: "user-5",
      role: "fieldman_2",
      jti: "jti-access-5",
    });
    await expect(verifyRefreshToken(access)).rejects.toThrow();
  });
});
