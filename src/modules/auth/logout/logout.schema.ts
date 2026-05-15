import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const logoutResponseSchema = successEnvelope(
  z.object({
    message: z.string(),
  }),
);
export type LogoutResponse = z.infer<typeof logoutResponseSchema>;

export const MOCK_RESPONSE: LogoutResponse = {
  success: true,
  data: {
    message: "Berhasil keluar dari sistem",
  },
};
