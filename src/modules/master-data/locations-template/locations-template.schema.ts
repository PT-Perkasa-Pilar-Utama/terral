import { z } from "@/lib/zod";

export const locationsTemplateRequestSchema = z.object({});
export type LocationsTemplateRequest = z.infer<typeof locationsTemplateRequestSchema>;

export const locationsTemplateResponseSchema = z.instanceof(Buffer);
export type LocationsTemplateResponse = Buffer;
