import { describe, it, expect } from "bun:test";
import { toggleColumn } from "@/lib/column-search";
import type { SearchColumnOption } from "@/lib/column-search";

const OPTIONS: SearchColumnOption[] = [
  { key: "code", label: "Kode" },
  { key: "name", label: "Nama" },
  { key: "category", label: "Kategori" },
];
const ALL = ["code", "name", "category"];

describe("toggleColumn", () => {
  it("unticks a selected column", () => {
    expect(toggleColumn(ALL, OPTIONS, "name")).toEqual(["code", "category"]);
  });

  it("ticks a column back and keeps the option order", () => {
    expect(toggleColumn(["code", "category"], OPTIONS, "name")).toEqual(ALL);
  });

  it("refuses to untick the last column", () => {
    expect(toggleColumn(["name"], OPTIONS, "name")).toEqual(["name"]);
  });
});
