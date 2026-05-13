import { z } from "@/lib/zod";
import { userSchema } from "../master-data.schema";

export const usersListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(userSchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type UsersListResponse = z.infer<typeof usersListResponseSchema>;

export const MOCK_RESPONSE: UsersListResponse = {
  success: true,
  data: [
    {
      id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001",
      name: "Super Admin 1",
      username: "Admin1",
      role: "super_admin",
      is_active: true,
    },
  ],
  meta: {
    page: 1,
    limit: 20,
    total: 1,
  },
};
