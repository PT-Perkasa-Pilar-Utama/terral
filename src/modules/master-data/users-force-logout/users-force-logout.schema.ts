import { z } from "@/lib/zod";

export const usersForceLogoutResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ user_id: z.string().uuid(), invalidated_tokens: z.number().int() }),
});
export type UsersForceLogoutResponse = z.infer<typeof usersForceLogoutResponseSchema>;

export const MOCK_RESPONSE: UsersForceLogoutResponse = {
  success: true,
  data: {
    user_id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a002",
    invalidated_tokens: 1,
  },
};
