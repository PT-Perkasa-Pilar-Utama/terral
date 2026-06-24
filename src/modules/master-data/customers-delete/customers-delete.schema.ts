import { z } from "@/lib/zod";

export const customersDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }),
});
export type customersDeleteResponse = z.infer<typeof customersDeleteResponseSchema>;
