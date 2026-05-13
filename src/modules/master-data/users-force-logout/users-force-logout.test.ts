import { describe, it, expect } from "bun:test";
import { usersForceLogoutService } from "./users-force-logout.service";
import { MOCK_RESPONSE } from "./users-force-logout.schema";

describe("usersForceLogoutService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(usersForceLogoutService()).toEqual(MOCK_RESPONSE);
  });
});
