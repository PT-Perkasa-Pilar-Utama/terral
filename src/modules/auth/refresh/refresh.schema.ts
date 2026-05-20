import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";
import { roleSchema } from "@terral/shared";

export const refreshResponseSchema = successEnvelope(
  z.object({
    access_token: z.string(),
    expires_in: z.number().int(),
    user: z.object({
      id: z.string(),
      name: z.string(),
      username: z.string(),
      role: roleSchema,
    }),
  }),
);
export type RefreshResponse = z.infer<typeof refreshResponseSchema>;

export const MOCK_RESPONSE: RefreshResponse = {
  success: true,
  data: {
    access_token: "v1.mock.refreshed.access.token",
    expires_in: 3600,
    user: {
      id: "00000000-0000-0000-0000-000000000000",
      name: "Mock User",
      username: "mockuser",
      role: "super_admin",
    },
  },
};
