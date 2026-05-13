import { describe, it, expect } from "bun:test";
import { driversListService } from "./drivers-list.service";
import { MOCK_RESPONSE } from "./drivers-list.schema";

describe("driversListService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(driversListService()).toEqual(MOCK_RESPONSE);
  });
});
