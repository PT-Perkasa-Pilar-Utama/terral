import { describe, it, expect } from "bun:test";
import { driversDeleteService } from "./drivers-delete.service";
import { MOCK_RESPONSE } from "./drivers-delete.schema";

describe("driversDeleteService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(driversDeleteService()).toEqual(MOCK_RESPONSE);
  });
});
