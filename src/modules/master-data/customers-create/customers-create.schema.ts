import { z } from "@/lib/zod";
import { customerSchema, customerCreateSchema } from "../master-data.schema";

export const customersCreateRequestSchema = customerCreateSchema;
export type customersCreateRequest = z.infer<typeof customersCreateRequestSchema>;

export const customersCreateResponseSchema = z.object({
  success: z.literal(true),
  data: customerSchema,
});
export type customersCreateResponse = z.infer<typeof customersCreateResponseSchema>;

export const MOCK_REQUEST: customersCreateRequest = {
  code: "PBI",
  name: "PT Pembangunan Berkah Indonesia",
  address: "Jl. Sudirman No. 1, Jakarta",
  contact: "Bapak Budi 0812-9000-0001",
};

export const MOCK_RESPONSE: customersCreateResponse = {
  success: true,
  data: {
    id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
    code: "PBI",
    name: "PT Pembangunan Berkah Indonesia",
    address: "Jl. Sudirman No. 1, Jakarta",
    contact: "Bapak Budi 0812-9000-0001",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:00:00+07:00",
  },
};
