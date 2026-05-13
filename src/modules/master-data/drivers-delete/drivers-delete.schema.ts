import { z } from "@/lib/zod";

export const driversDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }),
});
export type driversDeleteResponse = z.infer<typeof driversDeleteResponseSchema>;

export const MOCK_RESPONSE: driversDeleteResponse = {
  success: true,
  data: {
    id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
    is_active: false,
  },
};
