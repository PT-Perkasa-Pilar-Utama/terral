import { describe, it, expect } from "bun:test";
import { loginService } from "./login.service";
import { MOCK_RESPONSE } from "./login.schema";

describe("loginService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(loginService()).toEqual(MOCK_RESPONSE);
  });
});
