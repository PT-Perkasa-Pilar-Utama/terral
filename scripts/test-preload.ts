// Global bun test preload (wired via bunfig.toml [test] preload).
//
// CI runners have no .env, so @/lib/config would fail Zod validation and every
// test that touches config (auth/JWT, S3, QR) would break. Previously each test
// file worked around this with its own `mock.module("@/lib/config", ...)`, but
// Bun's mock.module() is process-global and sticky: a partial/invalid config
// mock (e.g. JWT_PRIVATE_KEY="x") leaked into later files and broke unrelated
// auth tests, with failures depending on file load order.
//
// This preload sets one valid env baseline once, before any test loads. Each
// var is filled only if absent, so a developer's real .env still takes
// precedence locally. With config valid everywhere, no test needs to globally
// mock @/lib/config.
import { generateKeyPair, exportPKCS8, exportSPKI } from "jose";

const { privateKey, publicKey } = await generateKeyPair("RS256", {
  extractable: true,
});
const jwtPrivateKey = Buffer.from(await exportPKCS8(privateKey), "utf8").toString("base64");
const jwtPublicKey = Buffer.from(await exportSPKI(publicKey), "utf8").toString("base64");

const defaults: Record<string, string> = {
  APP_ENV: "dev",
  APP_URL: "http://localhost:3000",
  DATABASE_URL: "postgres://test:test@localhost:5432/test",
  REDIS_URL: "redis://localhost:6379/0",
  JWT_PRIVATE_KEY: jwtPrivateKey,
  JWT_PUBLIC_KEY: jwtPublicKey,
  JWT_ACCESS_EXPIRY: "60m",
  JWT_REFRESH_EXPIRY: "7d",
  QR_HMAC_SECRET: "x".repeat(32),
  S3_BUCKET: "terral-test",
  S3_BUCKET_PREFIX: "dev/",
  S3_REGION: "ap-southeast-1",
  S3_ACCESS_KEY: "test-access-key",
  S3_SECRET_KEY: "test-secret-key",
  MAX_ATTACHMENT_SIZE_MB: "10",
};

for (const [key, value] of Object.entries(defaults)) {
  if (!Bun.env[key]) Bun.env[key] = value;
}

// Warm the lazy config cache now, while this baseline is the only env set.
// config snapshots Bun.env on first access and the cache is process-global.
// Test files that later overwrite Bun.env at module-eval time (their own
// ephemeral JWT keypair, etc.) would otherwise be the first to trigger the
// snapshot in the full suite, poisoning config for unrelated auth/JWT tests by
// load order. Locking it here makes every test see one valid, matched config.
const { config } = await import("@/lib/config");
void config.JWT_PRIVATE_KEY;
