import { describe, it, expect } from "bun:test";
import { locationsCreateService } from "./locations-create.service";
import { MOCK_RESPONSE } from "./locations-create.schema";

describe("locationsCreateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(locationsCreateService()).toEqual(MOCK_RESPONSE);
  });
});
