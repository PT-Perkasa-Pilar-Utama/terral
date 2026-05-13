import { describe, it, expect, afterAll } from "bun:test";

const originalEnv = { ...Bun.env };

Bun.env.APP_ENV = "dev";
Bun.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
Bun.env.REDIS_URL = "redis://localhost:6379/0";
Bun.env.JWT_PRIVATE_KEY = "x";
Bun.env.JWT_PUBLIC_KEY = "x";
Bun.env.JWT_ACCESS_EXPIRY = "60m";
Bun.env.JWT_REFRESH_EXPIRY = "7d";
Bun.env.QR_HMAC_SECRET = "x".repeat(32);
Bun.env.S3_BUCKET = "terral-test";
Bun.env.S3_BUCKET_PREFIX = "dev/";
Bun.env.S3_REGION = "ap-southeast-1";
Bun.env.S3_ACCESS_KEY = "AKIAxxxxx";
Bun.env.S3_SECRET_KEY = "secret";

const { signQrToken, verifyQrToken, newNonce } = await import("@/lib/qr");

afterAll(() => {
  for (const key of Object.keys(Bun.env)) {
    if (!(key in originalEnv)) delete Bun.env[key];
  }
});

describe("signQrToken / verifyQrToken", () => {
  it("round-trips a payload", async () => {
    const payload = { voucherId: "v-1", nonce: newNonce() };
    const token = await signQrToken(payload);
    expect(token.startsWith("v1.")).toBe(true);
    const verified = await verifyQrToken(token);
    expect(verified).toEqual(payload);
  });

  it("rejects a tampered voucherId", async () => {
    const token = await signQrToken({ voucherId: "v-1", nonce: "n" });
    const parts = token.split(".");
    parts[1] = "v-2";
    const tampered = parts.join(".");
    expect(await verifyQrToken(tampered)).toBeNull();
  });

  it("rejects a tampered signature", async () => {
    const token = await signQrToken({ voucherId: "v-1", nonce: "n" });
    const tampered = `${token}AA`;
    expect(await verifyQrToken(tampered)).toBeNull();
  });

  it("rejects an unknown version prefix", async () => {
    const token = await signQrToken({ voucherId: "v-1", nonce: "n" });
    const swapped = `v2${token.slice(2)}`;
    expect(await verifyQrToken(swapped)).toBeNull();
  });

  it("rejects a malformed token", async () => {
    expect(await verifyQrToken("not-a-token")).toBeNull();
    expect(await verifyQrToken("v1.only.three")).toBeNull();
  });

  it("produces different signatures for different nonces", async () => {
    const a = await signQrToken({ voucherId: "v-1", nonce: "a" });
    const b = await signQrToken({ voucherId: "v-1", nonce: "b" });
    expect(a).not.toBe(b);
  });
});

describe("newNonce", () => {
  it("returns a base64url-safe string of nonzero length", () => {
    const n = newNonce();
    expect(n.length).toBeGreaterThan(10);
    expect(n).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("produces distinct nonces on consecutive calls", () => {
    const a = newNonce();
    const b = newNonce();
    expect(a).not.toBe(b);
  });
});
