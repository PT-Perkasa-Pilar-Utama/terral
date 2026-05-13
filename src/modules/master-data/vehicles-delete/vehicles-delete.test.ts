import { describe, it, expect } from "bun:test";
import { vehiclesDeleteService } from "./vehicles-delete.service";
import { MOCK_RESPONSE } from "./vehicles-delete.schema";

describe("vehiclesDeleteService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(vehiclesDeleteService()).toEqual(MOCK_RESPONSE);
  });
});
