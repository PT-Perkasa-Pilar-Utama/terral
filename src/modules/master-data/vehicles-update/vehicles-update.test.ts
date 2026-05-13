import { describe, it, expect } from "bun:test";
import { vehiclesUpdateService } from "./vehicles-update.service";
import { MOCK_RESPONSE } from "./vehicles-update.schema";

describe("vehiclesUpdateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(vehiclesUpdateService()).toEqual(MOCK_RESPONSE);
  });
});
