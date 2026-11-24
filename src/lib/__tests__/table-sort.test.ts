import { describe, it, expect } from "bun:test";
import { NO_SORT, nextSort } from "@/lib/table-sort";

describe("nextSort", () => {
  it("starts a new column ascending", () => {
    expect(nextSort(NO_SORT, "name")).toEqual({ column: "name", direction: "asc" });
  });

  it("goes asc -> desc -> default on the same column", () => {
    const asc = nextSort(NO_SORT, "name");
    const desc = nextSort(asc, "name");
    expect(desc).toEqual({ column: "name", direction: "desc" });
    expect(nextSort(desc, "name")).toEqual(NO_SORT);
  });

  it("switching columns restarts ascending", () => {
    const desc = nextSort(nextSort(NO_SORT, "name"), "name");
    expect(nextSort(desc, "code")).toEqual({ column: "code", direction: "asc" });
  });
});
