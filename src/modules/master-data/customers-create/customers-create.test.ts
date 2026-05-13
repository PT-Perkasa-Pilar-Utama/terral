import { describe, it, expect } from "bun:test";
import { customersCreateService } from "./customers-create.service";
import { MOCK_RESPONSE } from "./customers-create.schema";

describe("customersCreateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(customersCreateService()).toEqual(MOCK_RESPONSE);
  });
});
