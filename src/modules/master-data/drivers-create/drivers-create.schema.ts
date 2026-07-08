import { z } from "@/lib/zod";
import { driverSchema, driverCreateSchema } from "../master-data.schema";

export const driversCreateRequestSchema = driverCreateSchema;
export type driversCreateRequest = z.infer<typeof driversCreateRequestSchema>;

export const driversCreateResponseSchema = z.object({
  success: z.literal(true),
  data: driverSchema,
});
export type driversCreateResponse = z.infer<typeof driversCreateResponseSchema>;

export const MOCK_REQUEST: driversCreateRequest = {
  code: "9001",
  name: "Yusuf",
  id_card_number: "3201011234567890",
  driver_license_number: "B-0011223344",
  phone: "0812-0000-0000",
};

export const MOCK_RESPONSE: driversCreateResponse = {
  success: true,
  data: {
    id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
    code: "9001",
    name: "Yusuf",
    id_card_number: "3201011234567890",
    driver_license_number: "B-0011223344",
    phone: "0812-0000-0000",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:00:00+07:00",
  },
};
