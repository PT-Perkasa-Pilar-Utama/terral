import { z } from "@/lib/zod";

export const vehiclesImportRequestSchema = z.object({});
export type VehiclesImportRequest = z.infer<typeof vehiclesImportRequestSchema>;

export const vehiclesImportResponseSchema = z.object({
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
export type VehiclesImportResponse = z.infer<typeof vehiclesImportResponseSchema>;
