import { describe, it, expect } from "bun:test";
import { logoutService } from "./logout.service";
import { MOCK_RESPONSE } from "./logout.schema";

describe("logoutService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(logoutService()).toEqual(MOCK_RESPONSE);
  });
});
