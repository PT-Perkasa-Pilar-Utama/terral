import { z } from "@/lib/zod";

export const travelAllowanceRatesExportRequestSchema = z.object({});
export type TravelAllowanceRatesExportRequest = z.infer<
  typeof travelAllowanceRatesExportRequestSchema
>;

export const travelAllowanceRatesExportResponseSchema = z.instanceof(Buffer);
export type TravelAllowanceRatesExportResponse = Buffer;
