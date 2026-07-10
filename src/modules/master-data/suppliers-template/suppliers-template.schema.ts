import { z } from "@/lib/zod";

export const suppliersTemplateRequestSchema = z.object({});
export type SuppliersTemplateRequest = z.infer<typeof suppliersTemplateRequestSchema>;

export const suppliersTemplateResponseSchema = z.instanceof(Buffer);
export type SuppliersTemplateResponse = Buffer;
