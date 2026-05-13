import { describe, it, expect } from "bun:test";
import { materialsUpdateService } from "./materials-update.service";
import { MOCK_RESPONSE } from "./materials-update.schema";

describe("materialsUpdateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(materialsUpdateService()).toEqual(MOCK_RESPONSE);
  });
});
