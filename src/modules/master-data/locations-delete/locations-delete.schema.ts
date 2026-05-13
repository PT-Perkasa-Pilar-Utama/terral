import { z } from "@/lib/zod";

export const locationsDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }),
});
export type locationsDeleteResponse = z.infer<typeof locationsDeleteResponseSchema>;

export const MOCK_RESPONSE: locationsDeleteResponse = {
  success: true,
  data: {
    id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
    is_active: false,
  },
};
