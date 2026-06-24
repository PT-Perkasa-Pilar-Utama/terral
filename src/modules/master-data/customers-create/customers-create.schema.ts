import { z } from "@/lib/zod";
import { customerSchema, customerCreateSchema } from "../master-data.schema";

export const customersCreateRequestSchema = customerCreateSchema;
export type customersCreateRequest = z.infer<typeof customersCreateRequestSchema>;

export const customersCreateResponseSchema = z.object({
  success: z.literal(true),
  data: customerSchema,
});
export type customersCreateResponse = z.infer<typeof customersCreateResponseSchema>;
