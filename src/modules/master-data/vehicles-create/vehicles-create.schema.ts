import { z } from "@/lib/zod";
import { vehicleSchema, vehicleCreateSchema } from "../master-data.schema";

export const vehiclesCreateRequestSchema = vehicleCreateSchema;
export type vehiclesCreateRequest = z.infer<typeof vehiclesCreateRequestSchema>;

export const vehiclesCreateResponseSchema = z.object({
  success: z.literal(true),
  data: vehicleSchema,
});
export type vehiclesCreateResponse = z.infer<typeof vehiclesCreateResponseSchema>;

export const MOCK_REQUEST: vehiclesCreateRequest = {
  plate_number: "B 9898 AKK",
  vehicle_type: "internal",
  vehicle_category: "DTT BU",
  capacity: "12 ton",
};

export const MOCK_RESPONSE: vehiclesCreateResponse = {
  success: true,
  data: {
    id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
    plate_number: "B 9898 AKK",
    vehicle_type: "internal",
    vehicle_category: "DTT BU",
    capacity: "12 ton",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:00:00+07:00",
  },
};
