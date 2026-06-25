import { z } from "@/lib/zod";

export const materialsExportRequestSchema = z.object({});
export type MaterialsExportRequest = z.infer<typeof materialsExportRequestSchema>;

export const materialsExportResponseSchema = z.instanceof(Buffer);
export type MaterialsExportResponse = Buffer;
