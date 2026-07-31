import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const loginRequestSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const loginResponseSchema = successEnvelope(
  z.object({
    access_token: z.string(),
    expires_in: z.number().int(),
    user: z.object({
      id: z.string().uuid(),
      name: z.string(),
      username: z.string(),
      role: z.enum(["fieldman_1", "fieldman_2", "super_admin", "cashier"]),
    }),
  }),
);
export type LoginResponse = z.infer<typeof loginResponseSchema>;

// Internal result from the service. Includes refresh_token which the handler
// needs for the Set-Cookie header but which is NOT in the API response body.
export type LoginServiceResult = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: {
    id: string;
    name: string;
    username: string;
    role: "fieldman_1" | "fieldman_2" | "super_admin" | "cashier";
  };
};

export const MOCK_REQUEST: LoginRequest = {
  username: "Admin1",
  password: "Admin123!",
};

export const MOCK_RESPONSE: LoginResponse = {
  success: true,
  data: {
    access_token: "v1.mock.access.token",
    expires_in: 3600,
    user: {
      id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001",
      name: "Super Admin 1",
      username: "Admin1",
      role: "super_admin",
    },
  },
};
