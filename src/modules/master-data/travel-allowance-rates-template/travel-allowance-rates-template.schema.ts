import { z } from "@/lib/zod";

export const travelAllowanceRatesTemplateRequestSchema = z.object({});
export type TravelAllowanceRatesTemplateRequest = z.infer<
  typeof travelAllowanceRatesTemplateRequestSchema
>;

export const travelAllowanceRatesTemplateResponseSchema = z.instanceof(Buffer);
export type TravelAllowanceRatesTemplateResponse = Buffer;
