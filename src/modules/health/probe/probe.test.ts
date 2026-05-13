import { describe, it, expect } from "bun:test";
import { probeDb, probeRedis, probeS3, probeServices } from "./probe.service";
import { componentHealthResponseSchema, servicesProbeResponseSchema } from "./probe.schema";

describe("probe services", () => {
  it("db / redis / s3 each return a schema-valid envelope", () => {
    for (const probe of [probeDb, probeRedis, probeS3]) {
      const parsed = componentHealthResponseSchema.safeParse(probe());
      expect(parsed.success).toBe(true);
    }
  });

  it("services probe returns every module", () => {
    const result = probeServices();
    const parsed = servicesProbeResponseSchema.safeParse(result);
    expect(parsed.success).toBe(true);
    expect(result.data.map((row) => row.module)).toEqual([
      "auth",
      "work-orders",
      "audit",
      "storage",
      "documents",
      "master-data",
      "health",
    ]);
  });
});
