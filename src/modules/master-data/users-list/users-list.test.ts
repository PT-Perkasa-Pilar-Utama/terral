import { describe, it, expect } from "bun:test";
import { usersListService } from "./users-list.service";
import { MOCK_RESPONSE } from "./users-list.schema";

describe("usersListService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(usersListService()).toEqual(MOCK_RESPONSE);
  });
});
