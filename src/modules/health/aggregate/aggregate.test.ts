import { describe, it, expect, mock } from "bun:test";

// Mock config before importing the service to prevent leaked partial mocks from other tests
mock.module("@/lib/config", () => ({
  config: {
    PORT: 3000,
    APP_ENV: "dev",
    APP_URL: "http://localhost:3000",
    DATABASE_URL: "postgres://test:test@localhost:54329/test",
    REDIS_URL: "redis://localhost:63799/0",
    JWT_PRIVATE_KEY: "x",
    JWT_PUBLIC_KEY: "x",
    JWT_ACCESS_EXPIRY: "60m",
    JWT_REFRESH_EXPIRY: "7d",
    QR_HMAC_SECRET: "x".repeat(32),
    S3_BUCKET: "test-bucket",
    S3_BUCKET_PREFIX: "dev/",
    S3_REGION: "ap-southeast-1",
    S3_ACCESS_KEY: "test",
    S3_SECRET_KEY: "test",
    MAX_ATTACHMENT_SIZE_MB: 10,
    RATE_LIMIT_DEFAULT_RPM: 120,
    RATE_LIMIT_AUTOCOMPLETE_RPM: 300,
    RATE_LIMIT_LOGIN_IP_PER_15M: 10,
  },
  isProd: () => false,
  isDev: () => true,
  isTest: () => false,
}));

const { aggregateHealthService } = await import("./aggregate.service");
const { aggregateHealthResponseSchema } = await import("./aggregate.schema");

describe("aggregateHealthService", () => {
  it("returns an envelope that matches the schema", async () => {
    const result = await aggregateHealthService();
    const parsed = aggregateHealthResponseSchema.safeParse(result);
    expect(parsed.success).toBe(true);
    expect(["ok", "degraded"]).toContain(result.data.status);
  });

  it("includes required top-level fields", async () => {
    const result = await aggregateHealthService();
    expect(result.data.app_env).toBe("dev");
    expect(typeof result.data.version).toBe("string");
    expect(typeof result.data.time).toBe("string");
  });

  it("includes all dependency keys", async () => {
    const result = await aggregateHealthService();
    const deps = Object.keys(result.data.dependencies);
    expect(deps).toContain("db");
    expect(deps).toContain("redis");
    expect(deps).toContain("s3");
  });

  it("includes all service keys", async () => {
    const result = await aggregateHealthService();
    const svc = Object.keys(result.data.services);
    expect(svc).toContain("auth");
    expect(svc).toContain("work_orders");
    expect(svc).toContain("health");
  });
});
