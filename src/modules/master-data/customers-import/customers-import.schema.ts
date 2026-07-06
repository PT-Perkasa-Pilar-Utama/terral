import { z } from "@/lib/zod";

export const customersImportResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    imported: z.number(),
    skipped: z.number(),
    conflicts: z.array(
      z.object({
        row: z.number(),
        key: z.string(),
        message: z.string(),
      }),
    ),
  }),
});
export type CustomersImportResponse = z.infer<typeof customersImportResponseSchema>;
