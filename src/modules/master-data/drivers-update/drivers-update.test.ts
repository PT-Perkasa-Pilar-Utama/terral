import { describe, it, expect } from "bun:test";
import { driversUpdateService } from "./drivers-update.service";
import { MOCK_RESPONSE } from "./drivers-update.schema";

describe("driversUpdateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(driversUpdateService()).toEqual(MOCK_RESPONSE);
  });
});
