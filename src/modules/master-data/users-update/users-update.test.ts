import { describe, it, expect } from "bun:test";
import { usersUpdateService } from "./users-update.service";
import { MOCK_RESPONSE } from "./users-update.schema";

describe("usersUpdateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(usersUpdateService()).toEqual(MOCK_RESPONSE);
  });
});
