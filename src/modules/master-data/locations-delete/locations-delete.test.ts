import { describe, it, expect } from "bun:test";
import { locationsDeleteService } from "./locations-delete.service";
import { MOCK_RESPONSE } from "./locations-delete.schema";

describe("locationsDeleteService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(locationsDeleteService()).toEqual(MOCK_RESPONSE);
  });
});
