import { z } from "@/lib/zod";

export const driversTemplateRequestSchema = z.object({});
export type DriversTemplateRequest = z.infer<typeof driversTemplateRequestSchema>;

export const driversTemplateResponseSchema = z.instanceof(Buffer);
export type DriversTemplateResponse = Buffer;
