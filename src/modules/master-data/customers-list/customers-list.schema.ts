import { z } from "@/lib/zod";
import { customerSchema } from "../master-data.schema";

export const customersListQuerySchema = z.object({
  q: z.string().optional().default(""),
  is_active: z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined) return true;
      return val !== "false";
    }),
  page: z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined) return 1;
      const parsed = parseInt(val, 10);
      return isNaN(parsed) || parsed < 1 ? 1 : parsed;
    }),
  limit: z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined) return 20;
      const parsed = parseInt(val, 10);
      return isNaN(parsed) || parsed < 1 ? 20 : parsed;
    }),
  sortBy: z.enum(["code", "name", "inisial"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export type CustomersListQuery = z.infer<typeof customersListQuerySchema>;

export const customersListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(customerSchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type customersListResponse = z.infer<typeof customersListResponseSchema>;
