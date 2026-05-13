import { describe, it, expect } from "bun:test";
import { usersCreateService } from "./users-create.service";
import { MOCK_RESPONSE } from "./users-create.schema";

describe("usersCreateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(usersCreateService()).toEqual(MOCK_RESPONSE);
  });
});
