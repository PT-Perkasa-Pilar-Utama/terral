import { z } from "@/lib/zod";

export const driversExportRequestSchema = z.object({});
export type DriversExportRequest = z.infer<typeof driversExportRequestSchema>;

export const driversExportResponseSchema = z.instanceof(Buffer);
export type DriversExportResponse = Buffer;
