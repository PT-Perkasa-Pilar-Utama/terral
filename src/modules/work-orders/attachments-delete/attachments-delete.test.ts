import { describe, it, expect } from "bun:test";
import { attachmentsDeleteService } from "./attachments-delete.service";
import { MOCK_RESPONSE } from "./attachments-delete.schema";

describe("attachmentsDeleteService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(attachmentsDeleteService()).toEqual(MOCK_RESPONSE);
  });
});
