import { describe, it, expect } from "bun:test";
import { locationsListService } from "./locations-list.service";
import { MOCK_RESPONSE } from "./locations-list.schema";

describe("locationsListService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(locationsListService()).toEqual(MOCK_RESPONSE);
  });
});
