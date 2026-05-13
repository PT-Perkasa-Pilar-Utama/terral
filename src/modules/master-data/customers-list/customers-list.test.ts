import { describe, it, expect } from "bun:test";
import { customersListService } from "./customers-list.service";
import { MOCK_RESPONSE } from "./customers-list.schema";

describe("customersListService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(customersListService()).toEqual(MOCK_RESPONSE);
  });
});
