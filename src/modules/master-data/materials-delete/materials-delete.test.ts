import { describe, it, expect } from "bun:test";
import { materialsDeleteService } from "./materials-delete.service";
import { MOCK_RESPONSE } from "./materials-delete.schema";

describe("materialsDeleteService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(materialsDeleteService()).toEqual(MOCK_RESPONSE);
  });
});
