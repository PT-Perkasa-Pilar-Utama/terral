import { z } from "@/lib/zod";

export const vehiclesDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }),
});
export type vehiclesDeleteResponse = z.infer<typeof vehiclesDeleteResponseSchema>;

export const MOCK_RESPONSE: vehiclesDeleteResponse = {
  success: true,
  data: {
    id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
    is_active: false,
  },
};
