import { describe, it, expect } from "bun:test";
import { calculateVolumeConversion } from "./volume-conversion";
import { ValidationError } from "@/lib/errors";

describe("calculateVolumeConversion", () => {
  it("successfully converts volumes with 3 decimal rounding", () => {
    // 35 / 1.4 = 25
    // 34 / 1.4 = 24.2857... -> 24.286
    // 34 - 35 = -1
    // -1 / 1.4 = -0.71428... -> -0.714
    const result = calculateVolumeConversion(35, 34, 1.4, 1);

    expect(result.loadingVolumeM3).toBe(25);
    expect(result.unloadingVolumeM3).toBe(24.286);
    expect(result.volumeDifferenceTons).toBe(-1);
    expect(result.volumeDifferenceM3).toBe(-0.714);
  });

  it("handles exact divisibility correctly", () => {
    const result = calculateVolumeConversion(30, 20, 2, 1);

    expect(result.loadingVolumeM3).toBe(15);
    expect(result.unloadingVolumeM3).toBe(10);
    expect(result.volumeDifferenceTons).toBe(-10);
    expect(result.volumeDifferenceM3).toBe(-5);
  });

  it("throws ValidationError if density_tons or density_m3 is 0 or negative", () => {
    expect(() => calculateVolumeConversion(35, 34, 0, 1)).toThrow(ValidationError);
    expect(() => calculateVolumeConversion(35, 34, -1, 1)).toThrow(ValidationError);
    expect(() => calculateVolumeConversion(35, 34, 1.4, 0)).toThrow(ValidationError);
    expect(() => calculateVolumeConversion(35, 34, 1.4, -1)).toThrow(ValidationError);
  });

  it("throws ValidationError if loading volume or unloading volume is negative", () => {
    expect(() => calculateVolumeConversion(-35, 34, 1.4, 1)).toThrow(ValidationError);
    expect(() => calculateVolumeConversion(35, -34, 1.4, 1)).toThrow(ValidationError);
  });
});
