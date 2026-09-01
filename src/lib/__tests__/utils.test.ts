import { describe, it, expect } from "bun:test";
import { stripDeletedSuffix } from "../utils";

describe("stripDeletedSuffix", () => {
  it("removes soft delete suffixes starting with _d_ followed by alphanumeric characters", () => {
    expect(stripDeletedSuffix("GABUNGAN_d_mrn192pt")).toBe("GABUNGAN");
    expect(stripDeletedSuffix("Perusahaan_d_12345")).toBe("Perusahaan");
    expect(stripDeletedSuffix("SUPP0001_d_jpt6x5kw")).toBe("SUPP0001");
  });

  it("does not alter names that do not end with a soft delete suffix", () => {
    expect(stripDeletedSuffix("GABUNGAN")).toBe("GABUNGAN");
    expect(stripDeletedSuffix("GABUNGAN_d_")).toBe("GABUNGAN_d_");
    expect(stripDeletedSuffix("GABUNGAN_d")).toBe("GABUNGAN_d");
    expect(stripDeletedSuffix("GABUNGAN_d_123_test")).toBe("GABUNGAN_d_123_test");
  });

  it("handles null, undefined, or empty strings gracefully while preserving nullability", () => {
    expect(stripDeletedSuffix(null)).toBe(null);
    expect(stripDeletedSuffix(undefined)).toBe(undefined);
    expect(stripDeletedSuffix("")).toBe("");
  });
});
