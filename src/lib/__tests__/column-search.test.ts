import { describe, it, expect } from "bun:test";
import { orderColumns, toggleColumn } from "@/lib/column-search";
import type { SearchColumnOption } from "@/lib/column-search";

const OPTIONS: SearchColumnOption[] = [
  { key: "code", label: "Kode" },
  { key: "name", label: "Nama" },
  { key: "category", label: "Kategori" },
];
const ALL = ["code", "name", "category"];

describe("orderColumns", () => {
  it("keeps the option order", () => {
    expect(orderColumns(["category", "code"], OPTIONS)).toEqual(["code", "category"]);
  });

  it("drops keys that are not options", () => {
    expect(orderColumns(["name", "unknown"], OPTIONS)).toEqual(["name"]);
  });
});

describe("toggleColumn", () => {
  it("unticks a selected column", () => {
    expect(toggleColumn(ALL, OPTIONS, "name")).toEqual(["code", "category"]);
  });

  it("ticks a column back and keeps the option order", () => {
    expect(toggleColumn(["code", "category"], OPTIONS, "name")).toEqual(ALL);
  });

  it("allows an empty draft (applying it is refused by the hook)", () => {
    expect(toggleColumn(["name"], OPTIONS, "name")).toEqual([]);
  });
});
