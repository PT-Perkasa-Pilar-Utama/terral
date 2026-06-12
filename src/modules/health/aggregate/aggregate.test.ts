import { describe, it, expect } from "bun:test";

// No @/lib/config mock: the real config loads from .env (APP_ENV=dev).
// Mocking it globally here leaked a partial/invalid config (e.g. JWT_PRIVATE_KEY="x")
// into every later test file, since Bun's mock.module() is process-global and sticky.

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
