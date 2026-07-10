import { z } from "@/lib/zod";

export const locationsExportRequestSchema = z.object({});
export type LocationsExportRequest = z.infer<typeof locationsExportRequestSchema>;

export const locationsExportResponseSchema = z.instanceof(Buffer);
export type LocationsExportResponse = Buffer;
