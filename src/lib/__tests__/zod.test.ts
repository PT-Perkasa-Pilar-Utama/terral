import { describe, expect, it } from "bun:test";
import { z } from "../zod";

describe("zod custom error map", () => {
  it("returns Bahasa Indonesia message for invalid enum value", () => {
    const schema = z.enum(["a", "b", "c"]);
    const result = schema.safeParse("x");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error?.issues[0]?.message).toBe(
        "Pilihan tidak valid: diharapkan salah satu dari (a & b & c)",
      );
    }
  });

  it("returns Bahasa Indonesia message for invalid discriminated union", () => {
    const schema = z.discriminatedUnion("type", [
      z.object({ type: z.literal("a") }),
      z.object({ type: z.literal("b") }),
    ]);
    const result = schema.safeParse({ type: "x" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error?.issues[0]?.message).toBe(
        "Pilihan tidak valid: diharapkan salah satu dari (a & b)",
      );
    }
  });
});
