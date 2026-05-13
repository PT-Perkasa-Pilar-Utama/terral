import { describe, it, expect } from "bun:test";
import { customersDeleteService } from "./customers-delete.service";
import { MOCK_RESPONSE } from "./customers-delete.schema";

describe("customersDeleteService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(customersDeleteService()).toEqual(MOCK_RESPONSE);
  });
});
