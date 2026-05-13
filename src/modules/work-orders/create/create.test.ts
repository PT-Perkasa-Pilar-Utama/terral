import { describe, it, expect } from "bun:test";
import { createService } from "./create.service";
import { MOCK_RESPONSE } from "./create.schema";

describe("createService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(createService()).toEqual(MOCK_RESPONSE);
  });
});
