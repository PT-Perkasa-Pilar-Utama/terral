import { describe, it, expect, mock, beforeEach } from "bun:test";
import { travelAllowanceRatesLookupService } from "./travel-allowance-rates-lookup.service";
import type { TravelAllowanceRateRow } from "@/db/schema";
import { UnprocessableEntityError, DomainError } from "@/lib/errors";

let mockRatesResult: TravelAllowanceRateRow[] = [];
let mockVehicleResult: Record<string, unknown>[] = [];
let isVehicleQuery = false;

const chain = {
  from: () => chain,
  where: () => chain,
  limit: () => Promise.resolve(isVehicleQuery ? mockVehicleResult : mockRatesResult),
};

const mockSelect = mock((arg?: unknown) => {
  isVehicleQuery =
    arg !== undefined && arg !== null && typeof arg === "object" && "vehicleCategoryId" in arg;
  return chain;
});

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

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
  beforeEach(() => {
    mockRatesResult = [];
    mockVehicleResult = [];
    isVehicleQuery = false;
  });

  it("returns mapped amount and currency when active rate is found with no category filter", async () => {
    mockRatesResult = [VALID_RATE];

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

  it("resolves category and returns rate when vehicle_id is provided", async () => {
    mockVehicleResult = [{ vehicleCategoryId: "00000000-0000-0000-0000-000000000003" }];
    mockRatesResult = [VALID_RATE];

    const response = await travelAllowanceRatesLookupService({
      origin_location_id: "00000000-0000-0000-0000-000000000001",
      destination_location_id: "00000000-0000-0000-0000-000000000002",
      vehicle_id: "vehicle-uuid",
    });

    expect(response.success).toBe(true);
    expect(response.data.amount).toBe(750001);
  });

  it("resolves category and returns rate when plate_number is provided", async () => {
    mockVehicleResult = [{ vehicleCategoryId: "00000000-0000-0000-0000-000000000003" }];
    mockRatesResult = [VALID_RATE];

    const response = await travelAllowanceRatesLookupService({
      origin_location_id: "00000000-0000-0000-0000-000000000001",
      destination_location_id: "00000000-0000-0000-0000-000000000002",
      plate_number: "B 1234 ABC",
    });

    expect(response.success).toBe(true);
  });

  it("throws DomainError VEHICLE_NOT_FOUND when vehicle is not found by ID", async () => {
    mockVehicleResult = [];

    await expect(
      travelAllowanceRatesLookupService({
        origin_location_id: "00000000-0000-0000-0000-000000000001",
        destination_location_id: "00000000-0000-0000-0000-000000000002",
        vehicle_id: "missing-vehicle-uuid",
      }),
    ).rejects.toThrow(new DomainError("VEHICLE_NOT_FOUND", "Kendaraan tidak ditemukan", 404));
  });

  it("throws UnprocessableEntityError with TRAVEL_ALLOWANCE_MAPPING_MISSING if active rate is not found", async () => {
    mockRatesResult = [];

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
