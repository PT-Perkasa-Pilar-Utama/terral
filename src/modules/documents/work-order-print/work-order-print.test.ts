import { describe, it, expect } from "bun:test";
import { workOrderPrintService } from "./work-order-print.service";
import { MOCK_RESPONSE } from "./work-order-print.schema";

describe("workOrderPrintService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(workOrderPrintService()).toEqual(MOCK_RESPONSE);
  });
});
