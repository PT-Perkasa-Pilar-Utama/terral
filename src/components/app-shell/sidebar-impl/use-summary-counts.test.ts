import { describe, it, expect } from "bun:test";
import { withCount } from "./use-summary-counts";

describe("withCount", () => {
  it("appends the count in parentheses", () => {
    expect(withCount("Ongoing", 3)).toBe("Ongoing (3)");
  });

  it("shows zero explicitly", () => {
    expect(withCount("Ready To Process", 0)).toBe("Ready To Process (0)");
  });

  it("falls back to the plain label while loading, failed, or disabled", () => {
    expect(withCount("Ongoing", undefined)).toBe("Ongoing");
  });
});
