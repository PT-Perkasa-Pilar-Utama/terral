import { describe, it, expect } from "bun:test";
import { travelAllowanceRatesListService } from "./travel-allowance-rates-list.service";
import { MOCK_RESPONSE } from "./travel-allowance-rates-list.schema";

describe("travelAllowanceRatesListService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(travelAllowanceRatesListService()).toEqual(MOCK_RESPONSE);
  });
});
