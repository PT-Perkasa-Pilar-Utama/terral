import { z } from "@/lib/zod";
import { driverSchema, driverPatchSchema } from "../master-data.schema";

export const driversUpdateRequestSchema = driverPatchSchema;
export type driversUpdateRequest = z.infer<typeof driversUpdateRequestSchema>;

export const driversUpdateResponseSchema = z.object({
  success: z.literal(true),
  data: driverSchema,
});
export type driversUpdateResponse = z.infer<typeof driversUpdateResponseSchema>;

export const MOCK_REQUEST: driversUpdateRequest = {
  phone: "0812-1111-2222",
};

export const MOCK_RESPONSE: driversUpdateResponse = {
  success: true,
  data: {
    id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
    code: "9001",
    name: "Yusuf",
    id_card_number: "3201011234567890",
    driver_license_number: "B-0011223344",
    phone: "0812-1111-2222",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:30:00+07:00",
  },
};
