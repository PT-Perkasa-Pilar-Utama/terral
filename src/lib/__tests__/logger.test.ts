import { describe, it, expect, afterAll } from "bun:test";
import type pino from "pino";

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

const { logger, requestLogger } = await import("@/lib/logger");

afterAll(() => {
  for (const key of Object.keys(Bun.env)) {
    if (!(key in originalEnv)) delete Bun.env[key];
  }
});

describe("logger", () => {
  it("is a valid Pino instance with expected methods", () => {
    expect(typeof logger.info).toBe("function");
    expect(typeof logger.error).toBe("function");
    expect(typeof logger.warn).toBe("function");
    expect(typeof logger.debug).toBe("function");
    expect(typeof logger.child).toBe("function");
  });

  it("has debug level in dev environment", () => {
    expect(logger.level).toBe("debug");
  });
});

describe("requestLogger", () => {
  it("returns a child logger that binds requestId in output", () => {
    const child = requestLogger("req-abc-123") as pino.Logger;
    expect(typeof child.info).toBe("function");
    expect(typeof child.child).toBe("function");

    // Verify requestId appears in the child logger's bindings
    const bindings = (child as unknown as { bindings(): Record<string, unknown> }).bindings();
    expect(bindings.requestId).toBe("req-abc-123");
  });
});
