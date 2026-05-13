import { describe, it, expect } from "bun:test";
import { attachmentsListService } from "./attachments-list.service";
import { MOCK_RESPONSE } from "./attachments-list.schema";

describe("attachmentsListService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(attachmentsListService()).toEqual(MOCK_RESPONSE);
  });
});
