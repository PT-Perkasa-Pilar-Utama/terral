import { z } from "@/lib/zod";

export const travelAllowanceRatesImportRequestSchema = z.object({});
export type TravelAllowanceRatesImportRequest = z.infer<
  typeof travelAllowanceRatesImportRequestSchema
>;

export const travelAllowanceRatesImportResponseSchema = z.object({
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
export type TravelAllowanceRatesImportResponse = z.infer<
  typeof travelAllowanceRatesImportResponseSchema
>;
