import { describe, it, expect } from "bun:test";
import { refreshService } from "./refresh.service";
import { MOCK_RESPONSE } from "./refresh.schema";

describe("refreshService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(refreshService()).toEqual(MOCK_RESPONSE);
  });
});
