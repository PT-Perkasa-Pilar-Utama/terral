import { describe, it, expect } from "bun:test";
import { travelAllowanceRatesLookupService } from "./travel-allowance-rates-lookup.service";
import { MOCK_RESPONSE } from "./travel-allowance-rates-lookup.schema";

describe("travelAllowanceRatesLookupService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(travelAllowanceRatesLookupService()).toEqual(MOCK_RESPONSE);
  });
});
