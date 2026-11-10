import { describe, it, expect } from "bun:test";
import { MIN_OPTIONS_FOR_ALL, selectsAllOptions, toFilterSlug } from "./cascading-select-utils";

describe("toFilterSlug", () => {
  it("converts multi-word labels to kebab-case slugs", () => {
    expect(toFilterSlug("Nama Pemasok")).toBe("nama-pemasok");
    expect(toFilterSlug("Lokasi Asal")).toBe("lokasi-asal");
    expect(toFilterSlug(" Jenis Kendaraan ")).toBe("jenis-kendaraan");
  });
});

const opt = (id: string) => ({ id });

describe("selectsAllOptions (picking every option equals 'Semua')", () => {
  it("is true when all 3 listed options are selected (US-32 Nama Pemasok / Nama Sopir)", () => {
    expect(selectsAllOptions([opt("a"), opt("b"), opt("c")], ["a", "b", "c"], "")).toBe(true);
  });

  it("is true when both of 2 listed options are selected (US-32 Nama Pemasok / Nama Pelanggan)", () => {
    expect(selectsAllOptions([opt("a"), opt("b")], ["b", "a"], "")).toBe(true);
  });

  it("is false while at least one listed option is not selected", () => {
    expect(selectsAllOptions([opt("a"), opt("b"), opt("c")], ["a", "b"], "")).toBe(false);
    expect(selectsAllOptions([opt("a"), opt("b")], [], "")).toBe(false);
  });

  it("is false while a search is active, because the list is filtered", () => {
    expect(selectsAllOptions([opt("a"), opt("b")], ["a", "b"], "alex")).toBe(false);
    expect(selectsAllOptions([opt("a"), opt("b")], ["a", "b"], "  ")).toBe(true);
  });

  it("is false for a single option, which is a real one-value filter", () => {
    expect(MIN_OPTIONS_FOR_ALL).toBe(2);
    expect(selectsAllOptions([opt("a")], ["a"], "")).toBe(false);
  });

  it("is false when there are no options", () => {
    expect(selectsAllOptions([], [], "")).toBe(false);
  });

  it("ignores selected ids that are no longer listed", () => {
    expect(selectsAllOptions([opt("a"), opt("b")], ["a", "b", "stale"], "")).toBe(true);
  });
});
