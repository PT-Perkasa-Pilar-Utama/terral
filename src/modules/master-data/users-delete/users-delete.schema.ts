import { z } from "@/lib/zod";

export const usersDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }),
});
export type UsersDeleteResponse = z.infer<typeof usersDeleteResponseSchema>;

export const MOCK_RESPONSE: UsersDeleteResponse = {
  success: true,
  data: {
    id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a002",
    is_active: false,
  },
};
