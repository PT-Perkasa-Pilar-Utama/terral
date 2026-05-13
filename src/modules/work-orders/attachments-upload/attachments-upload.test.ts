import { describe, it, expect } from "bun:test";
import { attachmentsUploadService } from "./attachments-upload.service";
import { MOCK_RESPONSE } from "./attachments-upload.schema";

describe("attachmentsUploadService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(attachmentsUploadService()).toEqual(MOCK_RESPONSE);
  });
});
