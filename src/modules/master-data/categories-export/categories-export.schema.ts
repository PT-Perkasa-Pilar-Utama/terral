import { z } from "@/lib/zod";

export const categoriesExportRequestSchema = z.object({});
export type CategoriesExportRequest = z.infer<typeof categoriesExportRequestSchema>;

export const categoriesExportResponseSchema = z.instanceof(Buffer);
export type CategoriesExportResponse = Buffer;
