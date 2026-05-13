import { describe, it, expect } from "bun:test";
import { additionalTravelAllowanceService } from "./additional-travel-allowance.service";
import { MOCK_RESPONSE } from "./additional-travel-allowance.schema";

describe("additionalTravelAllowanceService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(additionalTravelAllowanceService()).toEqual(MOCK_RESPONSE);
  });
});
