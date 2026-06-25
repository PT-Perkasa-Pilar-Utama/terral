import { z } from "@/lib/zod";

export const materialsTemplateRequestSchema = z.object({});
export type MaterialsTemplateRequest = z.infer<typeof materialsTemplateRequestSchema>;

export const materialsTemplateResponseSchema = z.instanceof(Buffer);
export type MaterialsTemplateResponse = Buffer;
