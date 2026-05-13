import { describe, it, expect } from "bun:test";
import { locationsUpdateService } from "./locations-update.service";
import { MOCK_RESPONSE } from "./locations-update.schema";

describe("locationsUpdateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(locationsUpdateService()).toEqual(MOCK_RESPONSE);
  });
});
