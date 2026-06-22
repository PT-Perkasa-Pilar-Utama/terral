import { z } from "@/lib/zod";
import { userSchema } from "../master-data.schema";

export const usersListQuerySchema = z.object({
  q: z.string().optional().default(""),
  is_active: z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined) return true;
      return val !== "false";
    }),
  page: z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined) return 1;
      const parsed = parseInt(val, 10);
      return isNaN(parsed) || parsed < 1 ? 1 : parsed;
    }),
  limit: z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined) return 20;
      const parsed = parseInt(val, 10);
      return isNaN(parsed) || parsed < 1 ? 20 : parsed;
    }),
});

export type UsersListQuery = z.infer<typeof usersListQuerySchema>;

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
