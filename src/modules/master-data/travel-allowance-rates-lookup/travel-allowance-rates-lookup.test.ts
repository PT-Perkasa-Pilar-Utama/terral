import { describe, it, expect, mock } from "bun:test";
import { travelAllowanceRatesLookupService } from "./travel-allowance-rates-lookup.service";
import type { TravelAllowanceRateRow } from "@/db/schema";
import { UnprocessableEntityError } from "@/lib/errors";

let mockDbResult: TravelAllowanceRateRow[] = [];

mock.module("@/db/client", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve(mockDbResult),
        }),
      }),
    }),
  },
}));

function resetMockToReturn(row: TravelAllowanceRateRow) {
  mockDbResult = [row];
}

function resetMockToEmpty() {
  mockDbResult = [];
}

const VALID_RATE: TravelAllowanceRateRow = {
  id: "rate-id-1",
  originLocationId: "00000000-0000-0000-0000-000000000001",
  destinationLocationId: "00000000-0000-0000-0000-000000000002",
  vehicleCategoryId: "00000000-0000-0000-0000-000000000003",
  amount: "750000.50",
  currency: "IDR",
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("travelAllowanceRatesLookupService", () => {
  it("returns mapped amount and currency when active rate is found", async () => {
    resetMockToReturn(VALID_RATE);

    const response = await travelAllowanceRatesLookupService({
      origin_location_id: "00000000-0000-0000-0000-000000000001",
      destination_location_id: "00000000-0000-0000-0000-000000000002",
    });

    expect(response).toEqual({
      success: true,
      data: {
        amount: 750001, // 750000.50 rounded to nearest integer
        currency: "IDR",
      },
    });
  });

  it("throws UnprocessableEntityError with TRAVEL_ALLOWANCE_MAPPING_MISSING if active rate is not found", async () => {
    resetMockToEmpty();

    await expect(
      travelAllowanceRatesLookupService({
        origin_location_id: "00000000-0000-0000-0000-000000000001",
        destination_location_id: "00000000-0000-0000-0000-000000000002",
      }),
    ).rejects.toThrow(
      new UnprocessableEntityError(
        "TRAVEL_ALLOWANCE_MAPPING_MISSING",
        "Tarif uang jalan tidak ditemukan untuk rute ini",
      ),
    );
  });
});
