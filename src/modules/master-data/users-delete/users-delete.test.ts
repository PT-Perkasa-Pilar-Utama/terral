import { describe, it, expect } from "bun:test";
import { usersDeleteService } from "./users-delete.service";
import { MOCK_RESPONSE } from "./users-delete.schema";

describe("usersDeleteService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(usersDeleteService()).toEqual(MOCK_RESPONSE);
  });
});
