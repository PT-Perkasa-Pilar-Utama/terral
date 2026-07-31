import { z } from "@/lib/zod";
import { vehicleSchema, vehiclePatchSchema } from "../master-data.schema";

export const vehiclesUpdateRequestSchema = vehiclePatchSchema;
export type vehiclesUpdateRequest = z.infer<typeof vehiclesUpdateRequestSchema>;

export const vehiclesUpdateResponseSchema = z.object({
  success: z.literal(true),
  data: vehicleSchema,
});
export type vehiclesUpdateResponse = z.infer<typeof vehiclesUpdateResponseSchema>;

export const MOCK_REQUEST: vehiclesUpdateRequest = {
  capacity: "14 ton",
};

export const MOCK_RESPONSE: vehiclesUpdateResponse = {
  success: true,
  data: {
    id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
    plate_number: "B 9898 AKK",
    vehicle_type: "internal",
    vehicle_category: "DTT BU",
    capacity: "14 ton",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:30:00+07:00",
  },
};
