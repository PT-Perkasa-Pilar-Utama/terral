import { z } from "@/lib/zod";

export const locationsImportResponseSchema = z.object({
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
export type LocationsImportResponse = z.infer<typeof locationsImportResponseSchema>;
export const locationsImportRequestSchema = z.object({});
export type LocationsImportRequest = z.infer<typeof locationsImportRequestSchema>;
