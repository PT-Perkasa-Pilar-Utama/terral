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

  it("starts at desc when startDirection is desc", () => {
    expect(nextSort(NO_SORT, "code", "desc")).toEqual({ column: "code", direction: "desc" });
  });

  it("goes desc -> asc -> default when startDirection is desc", () => {
    const desc = nextSort(NO_SORT, "code", "desc");
    const asc = nextSort(desc, "code", "desc");
    expect(asc).toEqual({ column: "code", direction: "asc" });
    expect(nextSort(asc, "code", "desc")).toEqual(NO_SORT);
  });

  it("switching to a desc-first column starts at desc", () => {
    const asc = nextSort(NO_SORT, "name");
    expect(nextSort(asc, "code", "desc")).toEqual({ column: "code", direction: "desc" });
  });
});
