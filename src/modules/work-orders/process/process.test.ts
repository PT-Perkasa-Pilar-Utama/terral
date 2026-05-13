import { describe, it, expect } from "bun:test";
import { processService } from "./process.service";
import { MOCK_RESPONSE } from "./process.schema";

describe("processService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(processService()).toEqual(MOCK_RESPONSE);
  });
});
