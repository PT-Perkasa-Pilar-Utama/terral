import { z } from "@/lib/zod";

export const customersDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }),
});
export type customersDeleteResponse = z.infer<typeof customersDeleteResponseSchema>;

export const MOCK_RESPONSE: customersDeleteResponse = {
  success: true,
  data: {
    id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
    is_active: false,
  },
};
