import { describe, it, expect } from "bun:test";
import { loadMinusUnload } from "./reporting-quantity";

describe("loadMinusUnload", () => {
  it("flips the stored unloading-minus-loading sign to loading minus unloading", () => {
    expect(loadMinusUnload(-1)).toBe(1);
    expect(loadMinusUnload(0.531)).toBe(-0.531);
  });

  it("keeps a zero difference as +0 instead of -0", () => {
    expect(Object.is(loadMinusUnload(0), 0)).toBe(true);
  });
});
