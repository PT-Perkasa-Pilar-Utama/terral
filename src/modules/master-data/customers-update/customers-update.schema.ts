import { z } from "@/lib/zod";
import { customerSchema, customerPatchSchema } from "../master-data.schema";

export const customersUpdateRequestSchema = customerPatchSchema;
export type customersUpdateRequest = z.infer<typeof customersUpdateRequestSchema>;

export const customersUpdateResponseSchema = z.object({
  success: z.literal(true),
  data: customerSchema,
});
export type customersUpdateResponse = z.infer<typeof customersUpdateResponseSchema>;
