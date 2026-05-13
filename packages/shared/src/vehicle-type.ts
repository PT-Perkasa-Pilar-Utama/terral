import { z } from "zod";

export const vehicleTypeSchema = z.enum(["internal", "external"]);
export type VehicleType = z.infer<typeof vehicleTypeSchema>;

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  internal: "Internal",
  external: "External",
};

// Prefix code used in display_number per AC-09.09.
export const VEHICLE_TYPE_PREFIX: Record<VehicleType, "INT" | "EXT"> = {
  internal: "INT",
  external: "EXT",
};
