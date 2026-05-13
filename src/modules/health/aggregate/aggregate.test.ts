import { describe, it, expect } from "bun:test";

// See probe.test.ts for the same rationale: stub env up-front so the live
// probes can resolve without throwing on config validation.
Bun.env.APP_ENV = "dev";
Bun.env.DATABASE_URL = "postgres://test:test@localhost:54329/test";
Bun.env.REDIS_URL = "redis://localhost:63799/0";
Bun.env.JWT_PRIVATE_KEY =
  Bun.env.JWT_PRIVATE_KEY ?? Buffer.from("-----BEGIN PRIVATE KEY-----\n").toString("base64");
Bun.env.JWT_PUBLIC_KEY =
  Bun.env.JWT_PUBLIC_KEY ?? Buffer.from("-----BEGIN PUBLIC KEY-----\n").toString("base64");
Bun.env.QR_HMAC_SECRET = Bun.env.QR_HMAC_SECRET ?? "x".repeat(32);
Bun.env.S3_BUCKET = Bun.env.S3_BUCKET ?? "test-bucket";
Bun.env.S3_BUCKET_PREFIX = Bun.env.S3_BUCKET_PREFIX ?? "dev/";
Bun.env.S3_REGION = Bun.env.S3_REGION ?? "ap-southeast-1";
Bun.env.S3_ACCESS_KEY = Bun.env.S3_ACCESS_KEY ?? "test-access";
Bun.env.S3_SECRET_KEY = Bun.env.S3_SECRET_KEY ?? "test-secret";

const { aggregateHealthService } = await import("./aggregate.service");
const { aggregateHealthResponseSchema } = await import("./aggregate.schema");

describe("aggregateHealthService", () => {
  it("returns an envelope that matches the schema", async () => {
    const result = await aggregateHealthService();
    const parsed = aggregateHealthResponseSchema.safeParse(result);
    expect(parsed.success).toBe(true);
    expect(["ok", "degraded", "down"]).toContain(result.data.status);
  });
});
