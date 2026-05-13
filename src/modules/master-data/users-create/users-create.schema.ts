import { z } from "@/lib/zod";
import { userSchema, userCreateSchema } from "../master-data.schema";

export const usersCreateRequestSchema = userCreateSchema;
export type UsersCreateRequest = z.infer<typeof usersCreateRequestSchema>;

export const usersCreateResponseSchema = z.object({ success: z.literal(true), data: userSchema });
export type UsersCreateResponse = z.infer<typeof usersCreateResponseSchema>;

export const MOCK_REQUEST: UsersCreateRequest = {
  name: "Super Admin 2",
  username: "Admin2",
  password: "Admin123!",
  role: "super_admin",
};

export const MOCK_RESPONSE: UsersCreateResponse = {
  success: true,
  data: {
    id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a002",
    name: "Super Admin 2",
    username: "Admin2",
    role: "super_admin",
    is_active: true,
  },
};
