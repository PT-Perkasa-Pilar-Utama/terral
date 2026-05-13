import { describe, it, expect } from "bun:test";
import { updateService } from "./update.service";
import { MOCK_RESPONSE } from "./update.schema";

describe("updateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(updateService()).toEqual(MOCK_RESPONSE);
  });
});
