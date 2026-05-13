import { describe, it, expect } from "bun:test";
import { travelAllowanceRatesCreateService } from "./travel-allowance-rates-create.service";
import { MOCK_RESPONSE } from "./travel-allowance-rates-create.schema";

describe("travelAllowanceRatesCreateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(travelAllowanceRatesCreateService()).toEqual(MOCK_RESPONSE);
  });
});
