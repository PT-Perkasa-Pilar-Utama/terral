import { z } from "@/lib/zod";

export const vehiclesTemplateRequestSchema = z.object({});
export type VehiclesTemplateRequest = z.infer<typeof vehiclesTemplateRequestSchema>;

export const vehiclesTemplateResponseSchema = z.instanceof(Buffer);
export type VehiclesTemplateResponse = Buffer;
