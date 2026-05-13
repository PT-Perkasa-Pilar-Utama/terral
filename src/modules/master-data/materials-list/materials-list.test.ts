import { describe, it, expect } from "bun:test";
import { materialsListService } from "./materials-list.service";
import { MOCK_RESPONSE } from "./materials-list.schema";

describe("materialsListService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(materialsListService()).toEqual(MOCK_RESPONSE);
  });
});
