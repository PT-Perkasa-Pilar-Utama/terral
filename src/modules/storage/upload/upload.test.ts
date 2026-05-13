import { describe, it, expect } from "bun:test";
import { uploadService } from "./upload.service";
import { MOCK_RESPONSE } from "./upload.schema";

describe("uploadService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(uploadService()).toEqual(MOCK_RESPONSE);
  });
});
