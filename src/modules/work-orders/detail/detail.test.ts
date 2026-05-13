import { describe, it, expect } from "bun:test";
import { detailService } from "./detail.service";
import { MOCK_RESPONSE } from "./detail.schema";

describe("detailService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(detailService()).toEqual(MOCK_RESPONSE);
  });
});
