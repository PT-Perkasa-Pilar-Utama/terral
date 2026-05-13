import { describe, it, expect } from "bun:test";
import { presignedService } from "./presigned.service";
import { MOCK_RESPONSE } from "./presigned.schema";

describe("presignedService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(presignedService()).toEqual(MOCK_RESPONSE);
  });
});
