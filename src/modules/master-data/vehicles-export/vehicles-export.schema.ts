import { z } from "@/lib/zod";

export const vehiclesExportRequestSchema = z.object({});
export type VehiclesExportRequest = z.infer<typeof vehiclesExportRequestSchema>;

export const vehiclesExportResponseSchema = z.instanceof(Buffer);
export type VehiclesExportResponse = Buffer;
