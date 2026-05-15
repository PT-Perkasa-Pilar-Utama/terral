import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const refreshResponseSchema = successEnvelope(
  z.object({
    access_token: z.string(),
    expires_in: z.number().int(),
  }),
);
export type RefreshResponse = z.infer<typeof refreshResponseSchema>;

export const MOCK_RESPONSE: RefreshResponse = {
  success: true,
  data: {
    access_token: "v1.mock.refreshed.access.token",
    expires_in: 3600,
  },
};
