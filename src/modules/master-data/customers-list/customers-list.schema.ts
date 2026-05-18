import { z } from "@/lib/zod";
import { customerSchema } from "../master-data.schema";

export const customersListQuerySchema = z.object({
  q: z.string().optional().default(""),
  is_active: z
    .string()
    .optional()
    .transform((val) => val !== "false")
    .default("true"),
  page: z
    .string()
    .optional()
    .transform((val) => parseInt(val ?? "1", 10))
    .pipe(z.number().int().positive().default(1)),
  limit: z
    .string()
    .optional()
    .transform((val) => parseInt(val ?? "20", 10))
    .pipe(z.number().int().positive().default(20)),
});

export type CustomersListQuery = z.infer<typeof customersListQuerySchema>;

export const customersListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(customerSchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type customersListResponse = z.infer<typeof customersListResponseSchema>;

export const MOCK_RESPONSE: customersListResponse = {
  success: true,
  data: [
    {
      id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
      code: "PBI",
      name: "PT Pembangunan Berkah Indonesia",
      address: "Jl. Sudirman No. 1, Jakarta",
      contact: "Bapak Budi 0812-9000-0001",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:00:00+07:00",
    },
  ],
  meta: {
    page: 1,
    limit: 20,
    total: 1,
  },
};
