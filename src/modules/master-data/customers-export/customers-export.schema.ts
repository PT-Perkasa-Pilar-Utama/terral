import { z } from "@/lib/zod";

export const customersExportRequestSchema = z.object({});
export type CustomersExportRequest = z.infer<typeof customersExportRequestSchema>;

export const customersExportResponseSchema = z.instanceof(Buffer);
export type CustomersExportResponse = Buffer;
