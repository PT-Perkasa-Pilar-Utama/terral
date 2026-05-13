import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const logoutResponseSchema = successEnvelope(z.object({ logged_out: z.literal(true) }));
export type LogoutResponse = z.infer<typeof logoutResponseSchema>;

export const MOCK_RESPONSE: LogoutResponse = {
  success: true,
  data: {
    logged_out: true,
  },
};
