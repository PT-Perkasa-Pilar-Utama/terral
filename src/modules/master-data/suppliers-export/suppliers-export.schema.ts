import { z } from "@/lib/zod";

export const suppliersExportRequestSchema = z.object({});
export type SuppliersExportRequest = z.infer<typeof suppliersExportRequestSchema>;

export const suppliersExportResponseSchema = z.instanceof(Buffer);
export type SuppliersExportResponse = Buffer;
