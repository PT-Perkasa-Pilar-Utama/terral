import { describe, it, expect } from "bun:test";
import { submitService } from "./submit.service";
import { MOCK_RESPONSE } from "./submit.schema";

describe("submitService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(submitService()).toEqual(MOCK_RESPONSE);
  });
});
