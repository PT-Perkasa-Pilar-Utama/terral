import { describe, it, expect } from "bun:test";
import { exportService } from "./export.service";
import { MOCK_RESPONSE } from "./export.schema";

describe("exportService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(exportService()).toEqual(MOCK_RESPONSE);
  });
});
