import { z } from "@/lib/zod";

export const customersTemplateRequestSchema = z.object({});
export type CustomersTemplateRequest = z.infer<typeof customersTemplateRequestSchema>;

export const customersTemplateResponseSchema = z.instanceof(Buffer);
export type CustomersTemplateResponse = Buffer;
