import { describe, it, expect } from "bun:test";
import { vehiclesListService } from "./vehicles-list.service";
import { MOCK_RESPONSE } from "./vehicles-list.schema";

describe("vehiclesListService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(vehiclesListService()).toEqual(MOCK_RESPONSE);
  });
});
