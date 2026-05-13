import { z } from "@/lib/zod";
import { customerSchema, customerPatchSchema } from "../master-data.schema";

export const customersUpdateRequestSchema = customerPatchSchema;
export type customersUpdateRequest = z.infer<typeof customersUpdateRequestSchema>;

export const customersUpdateResponseSchema = z.object({
  success: z.literal(true),
  data: customerSchema,
});
export type customersUpdateResponse = z.infer<typeof customersUpdateResponseSchema>;

export const MOCK_REQUEST: customersUpdateRequest = {
  contact: "Ibu Sinta 0812-9000-0002",
};

export const MOCK_RESPONSE: customersUpdateResponse = {
  success: true,
  data: {
    id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
    code: "PBI",
    name: "PT Pembangunan Berkah Indonesia",
    address: "Jl. Sudirman No. 1, Jakarta",
    contact: "Ibu Sinta 0812-9000-0002",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:30:00+07:00",
  },
};
