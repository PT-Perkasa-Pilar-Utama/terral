import { describe, it, expect } from "bun:test";
import { travelAllowanceRatesUpdateService } from "./travel-allowance-rates-update.service";
import { MOCK_RESPONSE } from "./travel-allowance-rates-update.schema";

describe("travelAllowanceRatesUpdateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(travelAllowanceRatesUpdateService()).toEqual(MOCK_RESPONSE);
  });
});
