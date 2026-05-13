import { z } from "@/lib/zod";

export const materialsDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }),
});
export type materialsDeleteResponse = z.infer<typeof materialsDeleteResponseSchema>;

export const MOCK_RESPONSE: materialsDeleteResponse = {
  success: true,
  data: {
    id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
    is_active: false,
  },
};
