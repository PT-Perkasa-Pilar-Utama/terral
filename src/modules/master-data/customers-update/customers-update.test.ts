import { describe, it, expect } from "bun:test";
import { customersUpdateService } from "./customers-update.service";
import { MOCK_RESPONSE } from "./customers-update.schema";

describe("customersUpdateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(customersUpdateService()).toEqual(MOCK_RESPONSE);
  });
});
