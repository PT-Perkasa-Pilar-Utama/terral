import { z } from "@/lib/zod";

export const driversImportRequestSchema = z.object({});
export type DriversImportRequest = z.infer<typeof driversImportRequestSchema>;

export const driversImportResponseSchema = z.object({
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
export type DriversImportResponse = z.infer<typeof driversImportResponseSchema>;
