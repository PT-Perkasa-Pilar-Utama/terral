import { describe, it, expect } from "bun:test";
import { travelAllowanceRatesDeleteService } from "./travel-allowance-rates-delete.service";
import { MOCK_RESPONSE } from "./travel-allowance-rates-delete.schema";

describe("travelAllowanceRatesDeleteService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(travelAllowanceRatesDeleteService()).toEqual(MOCK_RESPONSE);
  });
});
