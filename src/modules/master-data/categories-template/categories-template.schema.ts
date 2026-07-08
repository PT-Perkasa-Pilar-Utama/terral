import { z } from "@/lib/zod";

export const categoriesTemplateRequestSchema = z.object({});
export type CategoriesTemplateRequest = z.infer<typeof categoriesTemplateRequestSchema>;

export const categoriesTemplateResponseSchema = z.instanceof(Buffer);
export type CategoriesTemplateResponse = Buffer;
