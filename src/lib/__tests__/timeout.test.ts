import { describe, it, expect } from "bun:test";
import { withTimeout, withProbeTimeout, PROBE_TIMEOUT_MS } from "../timeout";

describe("timeout helpers", () => {
  describe("PROBE_TIMEOUT_MS", () => {
    it("exports 500ms as default probe timeout constant", () => {
      expect(PROBE_TIMEOUT_MS).toBe(500);
    });
  });

  describe("withTimeout", () => {
    it("resolves with value when underlying promise resolves before timeout", async () => {
      const fastPromise = new Promise<string>((resolve) => {
        setTimeout(() => resolve("success-value"), 20);
      });

      const result = await withTimeout(fastPromise, 100, "operation timed out");
      expect(result).toBe("success-value");
    });

    it("rejects with specified error message when timeout is exceeded", async () => {
      const slowPromise = new Promise<string>((resolve) => {
        setTimeout(() => resolve("too-late"), 150);
      });

      expect(withTimeout(slowPromise, 30, "custom timeout message")).rejects.toThrow(
        "custom timeout message",
      );
    });

    it("propagates underlying rejection if promise rejects before timeout", async () => {
      const failingPromise = new Promise<string>((_, reject) => {
        setTimeout(() => reject(new Error("original underlying failure")), 20);
      });

      expect(withTimeout(failingPromise, 100, "timeout error")).rejects.toThrow(
        "original underlying failure",
      );
    });
  });

  describe("withProbeTimeout", () => {
    it("resolves with value when promise finishes within PROBE_TIMEOUT_MS", async () => {
      const quickPromise = new Promise<number>((resolve) => {
        setTimeout(() => resolve(42), 20);
      });

      const result = await withProbeTimeout(quickPromise, "probe timed out");
      expect(result).toBe(42);
    });

    it("rejects with given message when promise exceeds PROBE_TIMEOUT_MS", async () => {
      const slowProbePromise = new Promise<number>((resolve) => {
        setTimeout(() => resolve(42), 600);
      });

      expect(withProbeTimeout(slowProbePromise, "storage probe timed out")).rejects.toThrow(
        "storage probe timed out",
      );
    });
  });
});
