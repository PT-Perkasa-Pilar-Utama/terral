import { describe, it, expect } from "bun:test";
import { materialsCreateService } from "./materials-create.service";
import { MOCK_RESPONSE } from "./materials-create.schema";

describe("materialsCreateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(materialsCreateService()).toEqual(MOCK_RESPONSE);
  });
});
