import { describe, it, expect } from "bun:test";
import { driversCreateService } from "./drivers-create.service";
import { MOCK_RESPONSE } from "./drivers-create.schema";

describe("driversCreateService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(driversCreateService()).toEqual(MOCK_RESPONSE);
  });
});
