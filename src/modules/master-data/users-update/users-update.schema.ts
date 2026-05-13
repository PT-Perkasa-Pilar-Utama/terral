import { z } from "@/lib/zod";
import { userSchema, userPatchSchema } from "../master-data.schema";

export const usersUpdateRequestSchema = userPatchSchema;
export type UsersUpdateRequest = z.infer<typeof usersUpdateRequestSchema>;

export const usersUpdateResponseSchema = z.object({ success: z.literal(true), data: userSchema });
export type UsersUpdateResponse = z.infer<typeof usersUpdateResponseSchema>;

export const MOCK_REQUEST: UsersUpdateRequest = {
  role: "fieldman_2",
};

export const MOCK_RESPONSE: UsersUpdateResponse = {
  success: true,
  data: {
    id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a002",
    name: "Super Admin 2",
    username: "Admin2",
    role: "fieldman_2",
    is_active: true,
  },
};
