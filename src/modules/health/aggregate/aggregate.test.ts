import { describe, it, expect } from "bun:test";
import { aggregateHealthService } from "./aggregate.service";
import { aggregateHealthResponseSchema } from "./aggregate.schema";

describe("aggregateHealthService", () => {
  it("returns an envelope that matches the schema", () => {
    const result = aggregateHealthService();
    const parsed = aggregateHealthResponseSchema.safeParse(result);
    expect(parsed.success).toBe(true);
    expect(result.data.status).toBe("ok");
  });
});
