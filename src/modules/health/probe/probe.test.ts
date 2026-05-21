import { describe, it, expect } from "bun:test";

// Tests run without live infrastructure. Set fake env up-front so the
// upstream `@/lib/config` and `@/db/client` modules initialise without
// throwing. Probes will resolve `success: false` against these fakes, which
// is what we want — the contract under test is the envelope shape, not the
// happy-path latency. A live integration check lives in the e2e smoke flow
// `00-smoke/health-page-renders.yaml`.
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

const { probeDb, probeRedis, probeS3, probeServices } = await import("./probe.service");
const {
  dbProbeResponseSchema,
  redisProbeResponseSchema,
  s3ProbeResponseSchema,
  servicesProbeResponseSchema,
} = await import("./probe.schema");

describe("probe services", () => {
  it("db returns a schema-valid envelope", async () => {
    const parsed = dbProbeResponseSchema.safeParse(await probeDb());
    expect(parsed.success).toBe(true);
  });

  it("redis returns a schema-valid envelope", async () => {
    const parsed = redisProbeResponseSchema.safeParse(await probeRedis());
    expect(parsed.success).toBe(true);
  });

  it("s3 returns a schema-valid envelope", async () => {
    const parsed = s3ProbeResponseSchema.safeParse(await probeS3());
    expect(parsed.success).toBe(true);
  });

  it("services probe returns a schema-valid object map", async () => {
    const result = await probeServices();
    const parsed = servicesProbeResponseSchema.safeParse(result);
    expect(parsed.success).toBe(true);
  });

  it("services probe covers all expected modules", async () => {
    const result = await probeServices();
    const keys = Object.keys(result.data);
    expect(keys).toContain("auth");
    expect(keys).toContain("work_orders");
    expect(keys).toContain("audit");
    expect(keys).toContain("storage");
    expect(keys).toContain("documents");
    expect(keys).toContain("master_data");
    expect(keys).toContain("health");
  });
});
