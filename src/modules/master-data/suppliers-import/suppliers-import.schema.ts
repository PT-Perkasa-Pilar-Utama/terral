import { z } from "@/lib/zod";

export const suppliersImportRequestSchema = z.object({});
export type SuppliersImportRequest = z.infer<typeof suppliersImportRequestSchema>;

export const suppliersImportResponseSchema = z.object({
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
export type SuppliersImportResponse = z.infer<typeof suppliersImportResponseSchema>;
