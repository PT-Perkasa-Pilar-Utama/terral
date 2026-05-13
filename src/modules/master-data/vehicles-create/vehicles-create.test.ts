import { describe, it, expect } from "bun:test";
import { vehiclesCreateService } from "./vehicles-create.service";
import { MOCK_RESPONSE } from "./vehicles-create.schema";

describe("vehiclesCreateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(vehiclesCreateService()).toEqual(MOCK_RESPONSE);
  });
});
