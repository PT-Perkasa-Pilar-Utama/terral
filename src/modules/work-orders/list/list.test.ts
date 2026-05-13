import { describe, it, expect } from "bun:test";
import { listService } from "./list.service";
import { MOCK_RESPONSE } from "./list.schema";

describe("listService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(listService()).toEqual(MOCK_RESPONSE);
  });
});
